<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Occurrence;
use App\Models\User;
use App\Notifications\CondoNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

class OccurrenceController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Occurrence::query()
            ->with(['condominium:id,name', 'unit:id,code', 'user:id,name'])
            ->latest();

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isManagement()) {
            $query->where('user_id', $user->id);
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('protocol', 'like', "%{$search}%")
                    ->orWhere('title', 'like', "%{$search}%")
                    ->orWhere('description', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%");
            });
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'category' => ['required', 'string', 'max:60'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['required', 'string', 'max:5000'],
            'location' => ['nullable', 'string', 'max:120'],
            'occurred_at' => ['required', 'date'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $nextNumber = (int) Occurrence::query()->max('id') + 1;
        $protocol = sprintf('OC-%s-%04d', now()->format('Y'), $nextNumber);

        $occurrence = Occurrence::query()->create([
            'condominium_id' => $condominiumId,
            'unit_id' => $user->unit_id,
            'user_id' => $user->id,
            'protocol' => $protocol,
            'category' => $validated['category'],
            'title' => trim((string) $validated['title']),
            'description' => trim((string) $validated['description']),
            'location' => isset($validated['location']) ? trim((string) $validated['location']) ?: null : null,
            'occurred_at' => $validated['occurred_at'],
            'status' => 'registrada',
        ]);

        $occurrence->load(['condominium:id,name', 'unit:id,code', 'user:id,name']);

        $managers = User::query()
            ->where('id', '!=', $user->id)
            ->where('condominium_id', $condominiumId)
            ->role(['administradora_condominio', 'sindico'])
            ->get();

        if ($managers->isNotEmpty()) {
            Notification::send(
                $managers,
                new CondoNotification(
                    title: "Nova ocorrência {$occurrence->protocol}",
                    body: "{$occurrence->title} — registrada por {$user->name}.",
                    category: 'ocorrencia',
                    actionUrl: '/ocorrencias',
                ),
            );
        }

        return response()->json(['data' => $occurrence], 201);
    }

    public function update(Request $request, Occurrence $occurrence): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode responder ocorrências.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $occurrence->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado à ocorrência de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['registrada', 'em_analise', 'resolvida', 'arquivada'])],
            'management_response' => ['nullable', 'string', 'max:3000'],
        ]);

        $occurrence->update($validated);
        $occurrence->load(['condominium:id,name', 'unit:id,code', 'user:id,name']);

        if ($occurrence->user && $occurrence->user->id !== $user->id) {
            $statusMap = [
                'registrada' => 'Registrada',
                'em_analise' => 'Em análise',
                'resolvida' => 'Resolvida',
                'arquivada' => 'Arquivada',
            ];
            $statusLabel = $statusMap[$occurrence->status] ?? $occurrence->status;

            $occurrence->user->notify(new CondoNotification(
                title: "Ocorrência {$occurrence->protocol} atualizada",
                body: "Status: {$statusLabel}.".($occurrence->management_response ? " Retorno: {$occurrence->management_response}" : ''),
                category: 'ocorrencia',
                actionUrl: '/ocorrencias',
            ));
        }

        return response()->json(['data' => $occurrence]);
    }
}
