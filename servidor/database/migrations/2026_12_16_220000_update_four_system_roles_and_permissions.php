<?php

use Illuminate\Database\Migrations\Migration;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $allPermissions = [
            'users.view',
            'users.manage',
            'condominiums.switch',
            'condominiums.manage',
            'announcements.view',
            'announcements.manage',
            'tickets.view',
            'tickets.create',
            'tickets.manage',
            'reservations.view',
            'reservations.create',
            'reservations.manage',
            'documents.view',
            'documents.manage',
            'maintenance.view',
            'maintenance.manage',
        ];

        foreach ($allPermissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        // Remove legacy role slug if present
        Role::query()->where('name', 'administradora')->delete();

        // 1. Administrador (perfil full — cadastra pessoas e define perfis de acesso)
        Role::findOrCreate('administrador', 'web')->syncPermissions($allPermissions);

        // 2. Administradora do Condomínio (gestão operacional multi-condomínio)
        Role::findOrCreate('administradora_condominio', 'web')->syncPermissions([
            'condominiums.switch',
            'condominiums.manage',
            'announcements.view',
            'announcements.manage',
            'tickets.view',
            'tickets.create',
            'tickets.manage',
            'reservations.view',
            'reservations.create',
            'reservations.manage',
            'documents.view',
            'documents.manage',
            'maintenance.view',
            'maintenance.manage',
        ]);

        // 3. Síndico (gestão do condomínio vinculado)
        Role::findOrCreate('sindico', 'web')->syncPermissions([
            'announcements.view',
            'announcements.manage',
            'tickets.view',
            'tickets.create',
            'tickets.manage',
            'reservations.view',
            'reservations.create',
            'reservations.manage',
            'documents.view',
            'documents.manage',
            'maintenance.view',
            'maintenance.manage',
        ]);

        // 4. Morador (autosserviço restrito ao próprio escopo)
        Role::findOrCreate('morador', 'web')->syncPermissions([
            'announcements.view',
            'tickets.view',
            'tickets.create',
            'reservations.view',
            'reservations.create',
            'documents.view',
            'maintenance.view',
        ]);
    }

    public function down(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        Role::query()->whereIn('name', ['administrador', 'administradora_condominio'])->delete();
        Permission::query()->whereIn('name', ['users.view', 'users.manage'])->delete();
    }
};
