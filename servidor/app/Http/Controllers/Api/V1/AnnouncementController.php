<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\Unit;
use App\Models\User;
use App\Notifications\CondoNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

class AnnouncementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('announcements.view')) {
            return response()->json(['message' => 'Sem permissão para visualizar comunicados.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Announcement::query()
            ->with(['condominium:id,name', 'author:id,name'])
            ->orderByDesc('pinned')
            ->latest();

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isManagement()) {
            $query->where('audience', 'all');
        }

        if ($request->boolean('pinned_only')) {
            $query->where('pinned', true);
        }

        if ($search = trim((string) $request->string('q'))) {
            $query->where(function ($sub) use ($search): void {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('body', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function audiencePreview(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('announcements.manage')) {
            return response()->json(['message' => 'Sem permissão para calcular destinatários.'], 403);
        }

        $condominiumId = $user->canSwitchCondominium()
            ? $request->integer('condominium_id')
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json([
                'units_count' => 0,
                'people_count' => 0,
                'emails_count' => 0,
                'available_blocks' => [],
            ]);
        }

        $targetType = (string) ($request->string('target_type')->toString() ?: 'all');
        $blocks = array_values(array_filter(
            is_array($request->input('target_blocks')) ? $request->input('target_blocks') : [],
            fn (mixed $b): bool => is_string($b) && trim($b) !== '',
        ));
        $roles = array_values(array_filter(
            is_array($request->input('target_roles')) ? $request->input('target_roles') : [],
            fn (mixed $r): bool => is_string($r) && trim($r) !== '',
        ));

        $recipientsQuery = $this->buildRecipientsQuery($condominiumId, $targetType, $blocks, $roles);

        $peopleCount = (clone $recipientsQuery)->count();
        $emailsCount = (clone $recipientsQuery)->whereNotNull('email')->where('email', '!=', '')->count();
        $unitsCount = (clone $recipientsQuery)->whereNotNull('unit_id')->distinct()->count('unit_id');

        $availableBlocks = Unit::query()
            ->where('condominium_id', $condominiumId)
            ->whereNotNull('block')
            ->where('block', '!=', '')
            ->distinct()
            ->orderBy('block')
            ->pluck('block')
            ->values()
            ->all();

        return response()->json([
            'units_count' => $unitsCount,
            'people_count' => $peopleCount,
            'emails_count' => $emailsCount,
            'available_blocks' => $availableBlocks,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('announcements.manage')) {
            return response()->json(['message' => 'Sem permissão para publicar comunicados.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['required', 'integer', 'exists:condominiums,id'],
            'title' => ['required', 'string', 'max:180'],
            'body' => ['required', 'string', 'max:5000'],
            'category' => ['sometimes', 'string', 'max:60'],
            'audience' => ['sometimes', 'in:all,management'],
            'target_type' => ['sometimes', Rule::in(['all', 'blocks', 'roles', 'management'])],
            'target_blocks' => ['nullable', 'array'],
            'target_blocks.*' => ['string', 'max:60'],
            'target_roles' => ['nullable', 'array'],
            'target_roles.*' => ['string', Rule::in(['morador', 'sindico', 'administradora_condominio'])],
            'channels' => ['nullable', 'array'],
            'channels.*' => ['string', Rule::in(['app', 'email'])],
            'pinned' => ['sometimes', 'boolean'],
            'require_read_confirmation' => ['sometimes', 'boolean'],
            'scheduled_at' => ['nullable', 'date'],
        ]);

        if (! $user->canSwitchCondominium() && (int) $validated['condominium_id'] !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Você só pode publicar comunicados no seu condomínio.'], 403);
        }

        $targetType = $validated['target_type'] ?? (($validated['audience'] ?? 'all') === 'management' ? 'management' : 'all');
        $audience = $validated['audience'] ?? ($targetType === 'management' ? 'management' : 'all');
        $channels = $validated['channels'] ?? ['app', 'email'];
        $targetBlocks = $targetType === 'blocks' ? ($validated['target_blocks'] ?? []) : null;
        $targetRoles = $targetType === 'roles' ? ($validated['target_roles'] ?? []) : null;

        $announcement = Announcement::query()->create([
            'condominium_id' => $validated['condominium_id'],
            'author_id' => $user->id,
            'title' => trim((string) $validated['title']),
            'body' => trim((string) $validated['body']),
            'category' => $validated['category'] ?? 'Aviso geral',
            'audience' => $audience,
            'target_type' => $targetType,
            'target_blocks' => $targetBlocks,
            'target_roles' => $targetRoles,
            'channels' => $channels,
            'pinned' => (bool) ($validated['pinned'] ?? false),
            'require_read_confirmation' => (bool) ($validated['require_read_confirmation'] ?? false),
            'scheduled_at' => $validated['scheduled_at'] ?? null,
        ]);

        $announcement->load(['condominium:id,name', 'author:id,name']);

        if (in_array('app', $channels, true) && $announcement->scheduled_at === null) {
            $recipients = $this->buildRecipientsQuery(
                (int) $announcement->condominium_id,
                $targetType,
                $targetBlocks ?? [],
                $targetRoles ?? [],
            )
                ->where('id', '!=', $user->id)
                ->get();

            if ($recipients->isNotEmpty()) {
                Notification::send(
                    $recipients,
                    new CondoNotification(
                        title: 'Novo comunicado: '.$announcement->title,
                        body: mb_strimwidth($announcement->body, 0, 180, '...'),
                        category: 'comunicado',
                        actionUrl: '/comunicacao',
                    ),
                );
            }
        }

        return response()->json(['data' => $announcement], 201);
    }

    public function update(Request $request, Announcement $announcement): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('announcements.manage')) {
            return response()->json(['message' => 'Sem permissão para fixar ou desafixar comunicados.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $announcement->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao comunicado de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'pinned' => ['required', 'boolean'],
        ]);

        $announcement->update(['pinned' => $validated['pinned']]);
        $announcement->load(['condominium:id,name', 'author:id,name']);

        return response()->json(['data' => $announcement]);
    }

    /**
     * @param  list<string>  $blocks
     * @param  list<string>  $roles
     * @return Builder<User>
     */
    private function buildRecipientsQuery(
        int $condominiumId,
        string $targetType,
        array $blocks,
        array $roles,
    ): Builder {
        $query = User::query()->where('condominium_id', $condominiumId);

        if ($targetType === 'management') {
            $query->role(['administrador', 'administradora_condominio', 'sindico']);
        } elseif ($targetType === 'blocks' && $blocks !== []) {
            $query->whereHas('unit', fn (Builder $u) => $u->whereIn('block', $blocks));
        } elseif ($targetType === 'roles' && $roles !== []) {
            $query->role($roles);
        }

        return $query;
    }
}
