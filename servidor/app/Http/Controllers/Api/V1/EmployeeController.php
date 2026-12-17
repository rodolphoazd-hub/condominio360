<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Employee;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class EmployeeController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode acessar funcionários.'], 403);
        }

        $condominiumId = $user->scopedCondominiumId($request->integer('condominium_id') ?: null);

        $query = Employee::query()
            ->with('condominium:id,name')
            ->orderBy('name');

        if ($condominiumId !== null) {
            $query->where('condominium_id', $condominiumId);
        }

        if ($status = $request->string('status')->trim()->toString()) {
            $query->where('status', $status);
        }

        if ($search = $request->string('q')->trim()->toString()) {
            $query->where(function ($builder) use ($search): void {
                $builder
                    ->where('name', 'like', "%{$search}%")
                    ->orWhere('role_title', 'like', "%{$search}%")
                    ->orWhere('phone', 'like', "%{$search}%")
                    ->orWhere('shift', 'like', "%{$search}%");
            });
        }

        return response()->json(['data' => $query->get()]);
    }

    public function store(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode cadastrar funcionários.'], 403);
        }

        $validated = $request->validate([
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'name' => ['required', 'string', 'max:140'],
            'role_title' => ['required', 'string', 'max:80'],
            'shift' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:140'],
            'document' => ['nullable', 'string', 'max:30'],
            'hired_at' => ['nullable', 'date'],
            'status' => ['sometimes', Rule::in(['ativo', 'ferias', 'afastado', 'desligado'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $condominiumId = $user->canSwitchCondominium()
            ? (int) ($validated['condominium_id'] ?? $user->condominium_id ?? 0)
            : (int) $user->condominium_id;

        if ($condominiumId <= 0) {
            return response()->json(['message' => 'Selecione um condomínio válido.'], 422);
        }

        $employee = Employee::query()->create([
            'condominium_id' => $condominiumId,
            'name' => trim((string) $validated['name']),
            'role_title' => trim((string) $validated['role_title']),
            'shift' => isset($validated['shift']) ? trim((string) $validated['shift']) ?: null : null,
            'phone' => isset($validated['phone']) ? trim((string) $validated['phone']) ?: null : null,
            'email' => isset($validated['email']) ? trim((string) $validated['email']) ?: null : null,
            'document' => isset($validated['document']) ? trim((string) $validated['document']) ?: null : null,
            'hired_at' => $validated['hired_at'] ?? null,
            'status' => $validated['status'] ?? 'ativo',
            'notes' => isset($validated['notes']) ? trim((string) $validated['notes']) ?: null : null,
        ]);

        return response()->json(['data' => $employee->load('condominium:id,name')], 201);
    }

    public function update(Request $request, Employee $employee): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode editar funcionários.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $employee->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao funcionário de outro condomínio.'], 403);
        }

        $validated = $request->validate([
            'name' => ['sometimes', 'required', 'string', 'max:140'],
            'role_title' => ['sometimes', 'required', 'string', 'max:80'],
            'shift' => ['nullable', 'string', 'max:40'],
            'phone' => ['nullable', 'string', 'max:40'],
            'email' => ['nullable', 'email', 'max:140'],
            'document' => ['nullable', 'string', 'max:30'],
            'hired_at' => ['nullable', 'date'],
            'status' => ['sometimes', Rule::in(['ativo', 'ferias', 'afastado', 'desligado'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ]);

        $employee->fill($validated)->save();

        return response()->json(['data' => $employee->fresh('condominium:id,name')]);
    }

    public function destroy(Request $request, Employee $employee): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if (! $user->isManagement()) {
            return response()->json(['message' => 'Apenas a gestão pode remover funcionários.'], 403);
        }

        if (! $user->canSwitchCondominium() && (int) $employee->condominium_id !== (int) $user->condominium_id) {
            return response()->json(['message' => 'Acesso negado ao funcionário de outro condomínio.'], 403);
        }

        $employee->delete();

        return response()->json(['status' => 'deleted']);
    }
}
