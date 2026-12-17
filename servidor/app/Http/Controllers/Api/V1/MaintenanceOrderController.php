<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\MaintenanceOrder;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MaintenanceOrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('maintenance.view')) {
            return response()->json(['message' => 'Sem permissão para visualizar manutenção.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = MaintenanceOrder::query()
            ->with('condominium:id,name')
            ->orderBy('due_date');

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isAdministrador() && ! $user->can('maintenance.manage')) {
            $query->where('is_public', true);
        }

        return response()->json([
            'data' => $query->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('maintenance.manage')) {
            return response()->json(['message' => 'Sem permissão para criar ordens de manutenção.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['required', 'integer', 'exists:condominiums,id'],
            'type' => ['required', 'in:preventiva,corretiva'],
            'title' => ['required', 'string', 'max:180'],
            'description' => ['required', 'string', 'max:5000'],
            'assignee_name' => ['required', 'string', 'max:120'],
            'due_date' => ['required', 'date'],
            'is_public' => ['sometimes', 'boolean'],
        ]);

        if (! $user->canSwitchCondominium() && (int) $validated['condominium_id'] !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado para criar ordem em outro condomínio.'], 403);
        }

        $order = MaintenanceOrder::query()->create([
            'condominium_id' => $validated['condominium_id'],
            'type' => $validated['type'],
            'title' => $validated['title'],
            'description' => $validated['description'],
            'assignee_name' => $validated['assignee_name'],
            'due_date' => $validated['due_date'],
            'status' => 'planejada',
            'is_public' => (bool) ($validated['is_public'] ?? true),
        ]);

        $order->load('condominium:id,name');

        return response()->json(['data' => $order], 201);
    }

    public function update(Request $request, MaintenanceOrder $maintenanceOrder): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isAdministrador() && ! $user->can('maintenance.manage')) {
            return response()->json(['message' => 'Sem permissão para atualizar ordens de manutenção.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $maintenanceOrder->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado à ordem de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:planejada,em_execucao,concluida'],
        ]);

        $maintenanceOrder->update($validated);
        $maintenanceOrder->load('condominium:id,name');

        return response()->json(['data' => $maintenanceOrder]);
    }
}
