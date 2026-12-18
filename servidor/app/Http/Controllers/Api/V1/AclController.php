<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class AclController extends Controller
{
    /** @var list<string> */
    public const EDITABLE_ROLES = [
        'administradora_condominio',
        'sindico',
        'morador',
    ];

    /** @var list<array{module: string, permissions: list<array{name: string, label: string}>}> */
    public const PERMISSION_CATALOG = [
        [
            'module' => 'Comunicação',
            'permissions' => [
                ['name' => 'announcements.view', 'label' => 'Visualizar comunicados'],
                ['name' => 'announcements.manage', 'label' => 'Publicar e fixar comunicados'],
            ],
        ],
        [
            'module' => 'Chamados',
            'permissions' => [
                ['name' => 'tickets.view', 'label' => 'Visualizar chamados'],
                ['name' => 'tickets.create', 'label' => 'Abrir novos chamados'],
                ['name' => 'tickets.manage', 'label' => 'Gerenciar status e responsável'],
            ],
        ],
        [
            'module' => 'Reservas',
            'permissions' => [
                ['name' => 'reservations.view', 'label' => 'Visualizar áreas e reservas'],
                ['name' => 'reservations.create', 'label' => 'Agendar e cancelar próprias reservas'],
                ['name' => 'reservations.manage', 'label' => 'Gerenciar reservas do condomínio'],
            ],
        ],
        [
            'module' => 'Documentos',
            'permissions' => [
                ['name' => 'documents.view', 'label' => 'Visualizar e baixar documentos'],
                ['name' => 'documents.manage', 'label' => 'Cadastrar e gerenciar documentos'],
            ],
        ],
        [
            'module' => 'Manutenção',
            'permissions' => [
                ['name' => 'maintenance.view', 'label' => 'Visualizar ordens de serviço'],
                ['name' => 'maintenance.manage', 'label' => 'Criar e atualizar ordens de serviço'],
            ],
        ],
        [
            'module' => 'Matriz do Condomínio',
            'permissions' => [
                ['name' => 'matrix.view', 'label' => 'Visualizar matriz do condomínio'],
                ['name' => 'matrix.manage', 'label' => 'Criar e editar blocos, unidades e áreas'],
            ],
        ],
        [
            'module' => 'Condomínios',
            'permissions' => [
                ['name' => 'condominiums.switch', 'label' => 'Alternar entre condomínios'],
                ['name' => 'condominiums.manage', 'label' => 'Cadastrar novos condomínios'],
            ],
        ],
    ];

    public function index(): JsonResponse
    {
        $labels = [
            'administradora_condominio' => 'Administradora do Condomínio',
            'sindico' => 'Síndico',
            'morador' => 'Morador',
        ];

        $roles = collect(self::EDITABLE_ROLES)->map(function (string $roleName) use ($labels): array {
            $role = Role::query()->where('name', $roleName)->with('permissions:id,name')->first();

            return [
                'name' => $roleName,
                'label' => $labels[$roleName],
                'permissions' => $role ? $role->permissions->pluck('name')->values()->all() : [],
            ];
        })->values();

        return response()->json([
            'catalog' => self::PERMISSION_CATALOG,
            'roles' => $roles,
        ]);
    }

    public function updateRole(Request $request, string $roleName): JsonResponse
    {
        if (! in_array($roleName, self::EDITABLE_ROLES, true)) {
            return response()->json([
                'message' => 'Apenas os perfis Administradora do Condomínio, Síndico e Morador podem ter permissões editadas.',
            ], 422);
        }

        $allowedPermissions = collect(self::PERMISSION_CATALOG)
            ->flatMap(fn (array $group): array => array_column($group['permissions'], 'name'))
            ->values()
            ->all();

        $validated = $request->validate([
            'permissions' => ['required', 'array'],
            'permissions.*' => ['required', 'string', 'in:'.implode(',', $allowedPermissions)],
        ]);

        foreach ($validated['permissions'] as $perm) {
            Permission::findOrCreate($perm, 'web');
        }

        $role = Role::findOrCreate($roleName, 'web');
        $role->syncPermissions($validated['permissions']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $actor = $request->user();
        $actor = $actor instanceof User ? $actor : null;
        $permissions = $role->permissions()->pluck('name')->values()->all();

        AuditLogger::record(
            user: $actor,
            module: 'ACL',
            action: 'acl.role_updated',
            description: "Permissões do perfil {$role->name} atualizadas.",
            condominiumId: $actor?->condominium_id,
            request: $request,
            targetType: Role::class,
            targetId: $role->id,
            metadata: ['permissions' => $permissions],
        );

        return response()->json([
            'data' => [
                'name' => $role->name,
                'permissions' => $permissions,
            ],
            'message' => 'Permissões do perfil atualizadas com sucesso.',
        ]);
    }
}
