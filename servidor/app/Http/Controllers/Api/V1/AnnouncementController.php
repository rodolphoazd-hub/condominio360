<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use App\Models\User;
use App\Notifications\CondoNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;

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
            ->orderByDesc('created_at');

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isAdministrador() && ! $user->can('announcements.manage')) {
            $query->where('audience', 'all');
        }

        if ($request->boolean('pinned_only')) {
            $query->where('pinned', true);
        }

        if ($search = trim((string) $request->string('q'))) {
            $query->where(function ($sub) use ($search): void {
                $sub->where('title', 'like', "%{$search}%")
                    ->orWhere('body', 'like', "%{$search}%");
            });
        }

        return response()->json([
            'data' => $query->get(),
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
            'audience' => ['required', 'in:all,management'],
            'pinned' => ['sometimes', 'boolean'],
        ]);

        if (! $user->canSwitchCondominium() && (int) $validated['condominium_id'] !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Você só pode publicar comunicados no seu condomínio.'], 403);
        }

        $announcement = Announcement::query()->create([
            'condominium_id' => $validated['condominium_id'],
            'author_id' => $user->id,
            'title' => $validated['title'],
            'body' => $validated['body'],
            'audience' => $validated['audience'],
            'pinned' => (bool) ($validated['pinned'] ?? false),
        ]);

        $announcement->load(['condominium:id,name', 'author:id,name']);

        $recipientsQuery = User::query()
            ->where('id', '!=', $user->id)
            ->where('condominium_id', $announcement->condominium_id);

        if ($announcement->audience === 'management') {
            $recipientsQuery->role(['administrador', 'administradora_condominio', 'sindico']);
        }

        $recipients = $recipientsQuery->get();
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

        $announcement->update(['pinned' => (bool) $validated['pinned']]);
        $announcement->load(['condominium:id,name', 'author:id,name']);

        return response()->json(['data' => $announcement]);
    }
}
