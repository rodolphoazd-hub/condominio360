<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Pet;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class PetController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Pet::query()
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

        if ($species = $request->string('species')->trim()->toString()) {
            $query->where('species', $species);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('breed', 'like', "%{$search}%")
                    ->orWhere('color', 'like', "%{$search}%")
                    ->orWhereHas('user', fn ($u) => $u->where('name', 'like', "%{$search}%"));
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
            'unit_id' => ['nullable', 'integer', 'exists:units,id'],
            'name' => ['required', 'string', 'max:100'],
            'species' => ['required', Rule::in(['cachorro', 'gato', 'ave', 'outro'])],
            'breed' => ['nullable', 'string', 'max:80'],
            'size' => ['required', Rule::in(['pequeno', 'medio', 'grande'])],
            'color' => ['nullable', 'string', 'max:50'],
            'vaccinated' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $unitId = $user->isManagement()
            ? ($validated['unit_id'] ?? $user->unit_id)
            : $user->unit_id;

        $pet = Pet::query()->create([
            'condominium_id' => $condominiumId,
            'unit_id' => $unitId,
            'user_id' => $user->id,
            'name' => trim((string) $validated['name']),
            'species' => $validated['species'],
            'breed' => isset($validated['breed']) ? trim((string) $validated['breed']) ?: null : null,
            'size' => $validated['size'],
            'color' => isset($validated['color']) ? trim((string) $validated['color']) ?: null : null,
            'vaccinated' => (bool) ($validated['vaccinated'] ?? true),
            'notes' => isset($validated['notes']) ? trim((string) $validated['notes']) ?: null : null,
        ]);

        return response()->json([
            'data' => $pet->load(['condominium:id,name', 'unit:id,code', 'user:id,name']),
        ], 201);
    }

    public function update(Request $request, Pet $pet): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canMutate($user, $pet)) {
            return response()->json(['message' => 'Sem permissão para alterar este pet.'], 403);
        }

        $validated = $request->validate([
            'unit_id' => ['nullable', 'integer', 'exists:units,id'],
            'name' => ['sometimes', 'required', 'string', 'max:100'],
            'species' => ['sometimes', Rule::in(['cachorro', 'gato', 'ave', 'outro'])],
            'breed' => ['nullable', 'string', 'max:80'],
            'size' => ['sometimes', Rule::in(['pequeno', 'medio', 'grande'])],
            'color' => ['nullable', 'string', 'max:50'],
            'vaccinated' => ['sometimes', 'boolean'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        if (! $user->isManagement()) {
            unset($validated['unit_id']);
        }

        $pet->fill($validated)->save();

        return response()->json([
            'data' => $pet->fresh(['condominium:id,name', 'unit:id,code', 'user:id,name']),
        ]);
    }

    public function destroy(Request $request, Pet $pet): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $this->canMutate($user, $pet)) {
            return response()->json(['message' => 'Sem permissão para remover este pet.'], 403);
        }

        $pet->delete();

        return response()->json(['status' => 'deleted']);
    }

    private function canMutate(User $user, Pet $pet): bool
    {
        if ($user->isAdministrador()) {
            return true;
        }

        if ($user->isManagement()) {
            return (int) $pet->condominium_id === (int) $user->condominium_id;
        }

        return (int) $pet->user_id === (int) $user->id;
    }
}
