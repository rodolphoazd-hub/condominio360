<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('condominiums', function (Blueprint $table): void {
            $table->unsignedSmallInteger('blocks_count')->default(0)->after('units_count');
            $table->unsignedSmallInteger('floors_per_block')->default(0)->after('blocks_count');
            $table->unsignedSmallInteger('units_per_floor')->default(0)->after('floors_per_block');
            $table->text('matrix_notes')->nullable()->after('units_per_floor');
        });

        app(PermissionRegistrar::class)->forgetCachedPermissions();

        $matrixPermissions = ['matrix.view', 'matrix.manage'];
        foreach ($matrixPermissions as $permission) {
            Permission::findOrCreate($permission, 'web');
        }

        if ($admin = Role::query()->where('name', 'administrador')->first()) {
            $admin->givePermissionTo($matrixPermissions);
        }

        if ($administradora = Role::query()->where('name', 'administradora_condominio')->first()) {
            $administradora->givePermissionTo($matrixPermissions);
        }
    }

    public function down(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        Permission::query()->whereIn('name', ['matrix.view', 'matrix.manage'])->delete();

        Schema::table('condominiums', function (Blueprint $table): void {
            $table->dropColumn(['blocks_count', 'floors_per_block', 'units_per_floor', 'matrix_notes']);
        });
    }
};
