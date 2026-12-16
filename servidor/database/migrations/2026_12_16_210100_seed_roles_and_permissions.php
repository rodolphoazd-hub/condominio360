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

        $permissions = [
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

        foreach ($permissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        Role::findOrCreate('administradora', 'web')->syncPermissions($permissions);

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

        Role::query()->whereIn('name', ['administradora', 'sindico', 'morador'])->delete();
        Permission::query()->whereIn('name', [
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
        ])->delete();
    }
};
