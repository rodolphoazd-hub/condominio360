<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\UsefulContact;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class UsefulContactController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = UsefulContact::query()
            ->with('condominium:id,name')
            ->orderByDesc('is_emergency')
            ->orderBy('category')
            ->orderBy('name');

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if ($category = $request->string('category')->trim()->toString()) {
            $query->where('category', $category);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%")
                    ->orWhere('notes', 'like', "%{$search}%");
            });
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode cadastrar telefones úteis.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'name' => ['required', 'string', 'max:120'],
            'category' => ['required', 'string', 'max:60'],
            'phone' => ['required', 'string', 'max:40'],
            'whatsapp' => ['nullable', 'string', 'max:40'],
            'hours' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:255'],
            'is_emergency' => ['sometimes', 'boolean'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $contact = UsefulContact::query()->create([
            'condominium_id' => $condominiumId,
            'name' => trim((string) $validated['name']),
            'category' => trim((string) $validated['category']),
            'phone' => trim((string) $validated['phone']),
            'whatsapp' => isset($validated['whatsapp']) ? trim((string) $validated['whatsapp']) ?: null : null,
            'hours' => isset($validated['hours']) ? trim((string) $validated['hours']) ?: null : null,
            'notes' => isset($validated['notes']) ? trim((string) $validated['notes']) ?: null : null,
            'is_emergency' => (bool) ($validated['is_emergency'] ?? false),
        ]);

        return response()->json(['data' => $contact->load('condominium:id,name')], 201);
    }

    public function update(Request $request, UsefulContact $usefulContact): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode editar telefones úteis.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $usefulContact->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao contato de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:120'],
            'category' => ['sometimes', 'required', 'string', 'max:60'],
            'phone' => ['sometimes', 'required', 'string', 'max:40'],
            'whatsapp' => ['nullable', 'string', 'max:40'],
            'hours' => ['nullable', 'string', 'max:80'],
            'notes' => ['nullable', 'string', 'max:255'],
            'is_emergency' => ['sometimes', 'boolean'],
        ]);

        $usefulContact->fill($validated)->save();

        return response()->json(['data' => $usefulContact->fresh('condominium:id,name')]);
    }

    public function destroy(Request $request, UsefulContact $usefulContact): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode remover telefones úteis.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $usefulContact->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao contato de outro condomínio.'], 403);
        }

        $usefulContact->delete();

        return response()->json(['status' => 'deleted']);
    }
}
