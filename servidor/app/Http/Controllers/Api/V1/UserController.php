<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Unit;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class UserController extends Controller
{
    public const SYSTEM_ROLES = [
        [
            'name' => 'administrador',
            'label' => 'Administrador',
            'description' => 'Perfil full: gerencia usuários, perfis de acesso, condomínios e todos os módulos.',
        ],
        [
            'name' => 'administradora_condominio',
            'label' => 'Administradora do Condomínio',
            'description' => 'Gestão operacional consolidada de múltiplos condomínios.',
        ],
        [
            'name' => 'sindico',
            'label' => 'Síndico',
            'description' => 'Gestão operacional do condomínio vinculado.',
        ],
        [
            'name' => 'morador',
            'label' => 'Morador',
            'description' => 'Autosserviço para comunicados públicos, próprios chamados e reservas.',
        ],
    ];

    public function index(): JsonResponse
    {
        $users = User::query()
            ->with(['condominium:id,name,code', 'unit:id,code', 'roles:id,name'])
            ->orderByDesc('id')
            ->get()
            ->map(fn (User $u): array => [
                'id' => $u->id,
                'name' => $u->name,
                'email' => $u->email,
                'roles' => $u->getRoleNames()->values(),
                'condominium' => $u->condominium?->only(['id', 'name', 'code']),
                'unit' => $u->unit?->only(['id', 'code']),
                'created_at' => $u->created_at?->toIso8601String(),
            ]);

        return response()->json([
            'roles' => self::SYSTEM_ROLES,
            'data' => $users,
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:administradora_condominio,sindico,morador'],
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'unit_code' => ['nullable', 'string', 'max:60'],
        ]);

        $needsCondo = in_array($validated['role'], ['administradora_condominio', 'sindico', 'morador'], true);
        if ($needsCondo && empty($validated['condominium_id'])) {
            return response()->json([
                'message' => 'Condomínio é obrigatório para os perfis Administradora do Condomínio, Síndico e Morador.',
            ], 422);
        }

        $created = DB::transaction(function () use ($validated, $needsCondo): User {
            $condominiumId = $needsCondo ? (int) $validated['condominium_id'] : null;
            $unitId = null;

            if ($condominiumId && ! empty($validated['unit_code'])) {
                $unit = Unit::query()->firstOrCreate(
                    ['condominium_id' => $condominiumId, 'code' => trim($validated['unit_code'])],
                    ['block' => null, 'number' => trim($validated['unit_code'])],
                );
                $unitId = $unit->id;
            }

            /** @var User $user */
            $user = User::query()->create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'condominium_id' => $condominiumId,
                'unit_id' => $unitId,
            ]);

            $user->syncRoles([$validated['role']]);

            return $user->load(['condominium:id,name,code', 'unit:id,code']);
        });

        $actor = $request->user();

        AuditLogger::record(
            user: $actor instanceof User ? $actor : null,
            module: 'Usuários',
            action: 'user.created',
            description: "Usuário {$created->name} criado com o perfil {$created->getRoleNames()->first()}.",
            condominiumId: $created->condominium_id,
            request: $request,
            targetType: User::class,
            targetId: $created->id,
            metadata: ['role' => $created->getRoleNames()->first()],
        );

        return response()->json([
            'data' => [
                'id' => $created->id,
                'name' => $created->name,
                'email' => $created->email,
                'roles' => $created->getRoleNames()->values(),
                'condominium' => $created->condominium?->only(['id', 'name', 'code']),
                'unit' => $created->unit?->only(['id', 'code']),
                'created_at' => $created->created_at?->toIso8601String(),
            ],
        ], 201);
    }

    public function update(Request $request, User $user): JsonResponse
    {
        if ($user->isAdministrador()) {
            return response()->json(['message' => 'O perfil Administrador (full) não pode ser alterado pela interface.'], 403);
        }

        $validated = $request->validate([
            'role' => ['required', 'in:administradora_condominio,sindico,morador'],
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'unit_code' => ['nullable', 'string', 'max:60'],
        ]);

        $needsCondo = in_array($validated['role'], ['administradora_condominio', 'sindico', 'morador'], true);
        if ($needsCondo && empty($validated['condominium_id'])) {
            return response()->json([
                'message' => 'Condomínio é obrigatório para os perfis Administradora do Condomínio, Síndico e Morador.',
            ], 422);
        }

        $rolesBefore = $user->getRoleNames()->values()->all();

        DB::transaction(function () use ($user, $validated, $needsCondo): void {
            $condominiumId = $needsCondo ? (int) $validated['condominium_id'] : null;
            $unitId = null;

            if ($condominiumId && ! empty($validated['unit_code'])) {
                $unit = Unit::query()->firstOrCreate(
                    ['condominium_id' => $condominiumId, 'code' => trim($validated['unit_code'])],
                    ['block' => null, 'number' => trim($validated['unit_code'])],
                );
                $unitId = $unit->id;
            }

            $user->update([
                'condominium_id' => $condominiumId,
                'unit_id' => $unitId,
            ]);
            $user->syncRoles([$validated['role']]);
        });

        $user->load(['condominium:id,name,code', 'unit:id,code']);
        $rolesAfter = $user->getRoleNames()->values()->all();
        $roleChanged = $rolesBefore !== $rolesAfter;
        $description = $roleChanged
            ? "Usuário {$user->name} atualizado; perfil alterado de ".implode(', ', $rolesBefore).' para '.implode(', ', $rolesAfter).'.'
            : "Usuário {$user->name} atualizado.";
        $actor = $request->user();

        AuditLogger::record(
            user: $actor instanceof User ? $actor : null,
            module: 'Usuários',
            action: 'user.updated',
            description: $description,
            condominiumId: $user->condominium_id,
            request: $request,
            targetType: User::class,
            targetId: $user->id,
            metadata: $roleChanged ? ['roles_before' => $rolesBefore, 'roles_after' => $rolesAfter] : null,
        );

        return response()->json([
            'data' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'roles' => $user->getRoleNames()->values(),
                'condominium' => $user->condominium?->only(['id', 'name', 'code']),
                'unit' => $user->unit?->only(['id', 'code']),
                'created_at' => $user->created_at?->toIso8601String(),
            ],
        ]);
    }

    public function destroy(Request $request, User $user): JsonResponse
    {
        if ((int) $request->user()?->id === (int) $user->id || $user->isAdministrador()) {
            return response()->json(['message' => 'O perfil Administrador (full) não pode ser removido pela interface.'], 422);
        }

        $actor = $request->user();

        AuditLogger::record(
            user: $actor instanceof User ? $actor : null,
            module: 'Usuários',
            action: 'user.deleted',
            description: "Usuário {$user->name} removido.",
            condominiumId: $user->condominium_id,
            request: $request,
            targetType: User::class,
            targetId: $user->id,
        );

        $user->delete();

        return response()->json(['message' => 'Usuário removido com sucesso.']);
    }
}
