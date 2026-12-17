<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UnitController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode gerenciar unidades.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Unit::query()
            ->with('condominium:id,name')
            ->orderBy('block')
            ->orderBy('number');

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('code', 'like', "%{$search}%")
                    ->orWhere('block', 'like', "%{$search}%")
                    ->orWhere('number', 'like', "%{$search}%");
            });
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode cadastrar novas unidades.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'block' => ['nullable', 'string', 'max:60'],
            'number' => ['required', 'string', 'max:30'],
            'code' => ['nullable', 'string', 'max:80'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $block = isset($validated['block']) ? trim((string) $validated['block']) ?: null : null;
        $number = trim((string) $validated['number']);
        $code = isset($validated['code']) && trim((string) $validated['code']) !== ''
            ? trim((string) $validated['code'])
            : ($block ? "{$block} · {$number}" : "Unidade {$number}");

        $exists = Unit::query()
            ->where('condominium_id', $condominiumId)
            ->where('code', $code)
            ->exists();

        if ($exists) {
            return response()->json(['message' => "A unidade {$code} já está cadastrada neste condomínio."], 422);
        }

        $unit = Unit::query()->create([
            'condominium_id' => $condominiumId,
            'block' => $block,
            'number' => $number,
            'code' => $code,
        ]);

        return response()->json(['data' => $unit->load('condominium:id,name')], 201);
    }

    public function destroy(Request $request, Unit $unit): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode remover unidades.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $unit->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado à unidade de outro condomínio.'], 403);
        }

        $unit->delete();

        return response()->json(['status' => 'deleted']);
    }
}
