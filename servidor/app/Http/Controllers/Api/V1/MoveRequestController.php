<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MoveRequest;
use App\Models\User;
use App\Notifications\CondoNotification;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\Rule;

class MoveRequestController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = MoveRequest::query()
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

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $today = now()->toDateString();

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'type' => ['required', Rule::in(['entrada', 'saida'])],
            'move_date' => ['required', 'date', "after_or_equal:{$today}"],
            'time_slot' => ['required', 'string', 'max:40'],
            'carrier_name' => ['nullable', 'string', 'max:120'],
            'carrier_phone' => ['nullable', 'string', 'max:40'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $moveRequest = MoveRequest::query()->create([
            'condominium_id' => $condominiumId,
            'unit_id' => $user->unit_id,
            'user_id' => $user->id,
            'type' => $validated['type'],
            'move_date' => $validated['move_date'],
            'time_slot' => $validated['time_slot'],
            'carrier_name' => isset($validated['carrier_name']) ? trim((string) $validated['carrier_name']) ?: null : null,
            'carrier_phone' => isset($validated['carrier_phone']) ? trim((string) $validated['carrier_phone']) ?: null : null,
            'notes' => isset($validated['notes']) ? trim((string) $validated['notes']) ?: null : null,
            'status' => 'pendente',
        ]);

        $moveRequest->load(['condominium:id,name', 'unit:id,code', 'user:id,name']);

        $managers = User::query()
            ->where('id', '!=', $user->id)
            ->where('condominium_id', $condominiumId)
            ->role(['administradora_condominio', 'sindico'])
            ->get();

        $typeLabel = $moveRequest->type === 'entrada' ? 'Mudança de entrada' : 'Mudança de saída';

        if ($managers->isNotEmpty()) {
            Notification::send(
                $managers,
                new CondoNotification(
                    title: "Nova solicitação: {$typeLabel}",
                    body: "{$user->name} solicitou agendamento para {$moveRequest->move_date} ({$moveRequest->time_slot}).",
                    category: 'mudanca',
                    actionUrl: '/mudancas',
                ),
            );
        }

        return response()->json(['data' => $moveRequest], 201);
    }

    public function update(Request $request, MoveRequest $moveRequest): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode aprovar ou atualizar mudanças.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $moveRequest->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado à solicitação de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['pendente', 'aprovada', 'recusada', 'concluida'])],
            'management_notes' => ['nullable', 'string', 'max:2000'],
        ]);

        $moveRequest->update($validated);
        $moveRequest->load(['condominium:id,name', 'unit:id,code', 'user:id,name']);

        if ($moveRequest->user && $moveRequest->user->id !== $user->id) {
            $statusMap = [
                'pendente' => 'Pendente',
                'aprovada' => 'Aprovada',
                'recusada' => 'Recusada',
                'concluida' => 'Concluída',
            ];
            $statusLabel = $statusMap[$moveRequest->status] ?? $moveRequest->status;

            $moveRequest->user->notify(new CondoNotification(
                title: "Solicitação de mudança {$statusLabel}",
                body: "Sua solicitação para {$moveRequest->move_date} ({$moveRequest->time_slot}) foi atualizada para {$statusLabel}.".($moveRequest->management_notes ? " Observação: {$moveRequest->management_notes}" : ''),
                category: 'mudanca',
                actionUrl: '/mudancas',
            ));
        }

        return response()->json(['data' => $moveRequest]);
    }

    public function destroy(Request $request, MoveRequest $moveRequest): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $isOwner = (int) $moveRequest->user_id === (int) $user->id;
        $isCondoManager = $user->isManagement()
            && ($user->canSwitchCondominium() || (int) $moveRequest->condominium_id === (int) $user->condominium_id);

        if (! $isOwner && ! $isCondoManager) {
            return response()->json(['message' => 'Sem permissão para cancelar esta solicitação.'], 403);
        }

        if ($isOwner && ! $isCondoManager && $moveRequest->status !== 'pendente') {
            return response()->json(['message' => 'Somente solicitações pendentes podem ser canceladas pelo morador.'], 422);
        }

        $moveRequest->delete();

        return response()->json(['status' => 'deleted']);
    }
}
