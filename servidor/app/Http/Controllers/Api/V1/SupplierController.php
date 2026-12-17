<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Supplier;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class SupplierController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode acessar fornecedores.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Supplier::query()
            ->with('condominium:id,name')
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
                    ->orWhere('contact_name', 'like', "%{$search}%")
                    ->orWhere('document', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%");
            });
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode cadastrar fornecedores.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'name' => ['required', 'string', 'max:140'],
            'category' => ['required', 'string', 'max:60'],
            'document' => ['nullable', 'string', 'max:30'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:140'],
            'status' => ['sometimes', Rule::in(['ativo', 'inativo'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $supplier = Supplier::query()->create([
            'condominium_id' => $condominiumId,
            'name' => trim((string) $validated['name']),
            'category' => trim((string) $validated['category']),
            'document' => isset($validated['document']) ? trim((string) $validated['document']) ?: null : null,
            'contact_name' => isset($validated['contact_name']) ? trim((string) $validated['contact_name']) ?: null : null,
            'phone' => trim((string) $validated['phone']),
            'email' => isset($validated['email']) ? trim((string) $validated['email']) ?: null : null,
            'status' => $validated['status'] ?? 'ativo',
            'notes' => isset($validated['notes']) ? trim((string) $validated['notes']) ?: null : null,
        ]);

        return response()->json(['data' => $supplier->load('condominium:id,name')], 201);
    }

    public function update(Request $request, Supplier $supplier): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode editar fornecedores.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $supplier->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao fornecedor de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:140'],
            'category' => ['sometimes', 'required', 'string', 'max:60'],
            'document' => ['nullable', 'string', 'max:30'],
            'contact_name' => ['nullable', 'string', 'max:120'],
            'phone' => ['sometimes', 'required', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:140'],
            'status' => ['sometimes', Rule::in(['ativo', 'inativo'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $supplier->fill($validated)->save();

        return response()->json(['data' => $supplier->fresh('condominium:id,name')]);
    }

    public function destroy(Request $request, Supplier $supplier): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode remover fornecedores.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $supplier->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao fornecedor de outro condomínio.'], 403);
        }

        $supplier->delete();

        return response()->json(['status' => 'deleted']);
    }
}
