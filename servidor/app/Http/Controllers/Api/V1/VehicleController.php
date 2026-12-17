<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class VehicleController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Vehicle::query()
            ->with(['condominium:id,name', 'unit:id,code', 'user:id,name'])
            ->latest();

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if (! $user->isManagement()) {
            $query->where(function ($builder) use ($user): void {
                $builder->where('user_id', $user->id);
                if ($user->unit_id !== null) {
                    $builder->orWhere('unit_id', $user->unit_id);
                }
            });
        }

        if ($type = $request->string('type')->trim()->toString()) {
            $query->where('type', $type);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('model', 'like', "%{$search}%")
                    ->orWhere('brand', 'like', "%{$search}%")
                    ->orWhere('plate', 'like', "%{$search}%")
                    ->orWhere('color', 'like', "%{$search}%")
                    ->orWhere('parking_spot', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"));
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

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'type' => ['required', Rule::in(['carro', 'moto', 'bicicleta'])],
            'brand' => ['nullable', 'string', 'max:80'],
            'model' => ['required', 'string', 'max:100'],
            'color' => ['required', 'string', 'max:50'],
            'plate' => [
                Rule::requiredIf(fn (): bool => in_array($request->input('type'), ['carro', 'moto'], true)),
                'nullable',
                'string',
                'max:30',
            ],
            'parking_spot' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido para o cadastro.'], 422);
        }

        $plate = isset($validated['plate']) && trim((string) $validated['plate']) !== ''
            ? strtoupper(trim((string) $validated['plate']))
            : null;

        $vehicle = Vehicle::query()->create([
            'condominium_id' => $condominiumId,
            'unit_id' => $user->unit_id,
            'user_id' => $user->id,
            'type' => $validated['type'],
            'brand' => isset($validated['brand']) ? trim((string) $validated['brand']) ?: null : null,
            'model' => trim((string) $validated['model']),
            'color' => trim((string) $validated['color']),
            'plate' => $plate,
            'parking_spot' => isset($validated['parking_spot']) ? trim((string) $validated['parking_spot']) ?: null : null,
            'notes' => isset($validated['notes']) ? trim((string) $validated['notes']) ?: null : null,
        ]);

        return response()->json([
            'data' => $vehicle->load(['condominium:id,name', 'unit:id,code', 'user:id,name']),
        ], 201);
    }

    public function update(Request $request, Vehicle $vehicle): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canMutate($user, $vehicle)) {
            return response()->json(['message' => 'Sem permissão para alterar este cadastro.'], 403);
        }

        $nextType = (string) ($request->input('type') ?? $vehicle->type);

        $validated = $request->validate([
            'type' => ['sometimes', Rule::in(['carro', 'moto', 'bicicleta'])],
            'brand' => ['nullable', 'string', 'max:80'],
            'model' => ['sometimes', 'required', 'string', 'max:100'],
            'color' => ['sometimes', 'required', 'string', 'max:50'],
            'plate' => [
                Rule::requiredIf(fn (): bool => in_array($nextType, ['carro', 'moto'], true)),
                'nullable',
                'string',
                'max:30',
            ],
            'parking_spot' => ['nullable', 'string', 'max:50'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (array_key_exists('plate', $validated)) {
            $validated['plate'] = $validated['plate'] !== null && trim((string) $validated['plate']) !== ''
                ? strtoupper(trim((string) $validated['plate']))
                : null;
        }

        $vehicle->fill($validated)->save();

        return response()->json([
            'data' => $vehicle->fresh(['condominium:id,name', 'unit:id,code', 'user:id,name']),
        ]);
    }

    public function destroy(Request $request, Vehicle $vehicle): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canMutate($user, $vehicle)) {
            return response()->json(['message' => 'Sem permissão para remover este cadastro.'], 403);
        }

        $vehicle->delete();

        return response()->json(['status' => 'deleted']);
    }

    private function canMutate(User $user, Vehicle $vehicle): bool
    {
        if ($user->isAdministrador()) {
            return true;
        }

        if ($user->isManagement()) {
            return (int) $vehicle->condominium_id === (int) $user->condominium_id;
        }

        return (int) $vehicle->user_id === (int) $user->id;
    }
}
