<?php

use App\Models\Condominium;
use App\Models\User;
use Spatie\Permission\Models\Role;

it('migrates all four system profiles', function (): void {
    $roleNames = Role::query()->orderBy('name')->pluck('name')->all();

    expect($roleNames)->toBe([
        'administrador',
        'administradora_condominio',
        'morador',
        'sindico',
    ]);
});

it('allows Administrador to register users for all four profiles and update roles', function (): void {
    $admin = User::factory()->create();
    $admin->assignRole('administrador');

    $condo = Condominium::query()->create([
        'name' => 'Residencial Central',
        'code' => 'RC-01',
        'city' => 'São Paulo - SP',
        'units_count' => 80,
    ]);

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/users', [
            'name' => 'Maria Administradora',
            'email' => 'maria@adm.test',
            'password' => 'segredo123',
            'role' => 'administradora_condominio',
            'condominium_id' => $condo->id,
        ])
        ->assertCreated()
        ->assertJsonPath('data.roles.0', 'administradora_condominio')
        ->assertJsonPath('data.condominium.id', $condo->id);

    $moradorResponse = $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/users', [
            'name' => 'João Morador',
            'email' => 'joao@morador.test',
            'password' => 'segredo123',
            'role' => 'morador',
            'condominium_id' => $condo->id,
            'unit_code' => 'Bloco B - 204',
        ])
        ->assertCreated()
        ->assertJsonPath('data.roles.0', 'morador')
        ->assertJsonPath('data.unit.code', 'Bloco B - 204');

    $moradorId = $moradorResponse->json('data.id');

    $this->actingAs($admin, 'sanctum')
        ->patchJson("/api/v1/users/{$moradorId}", [
            'role' => 'sindico',
            'condominium_id' => $condo->id,
        ])
        ->assertOk()
        ->assertJsonPath('data.roles.0', 'sindico');
});

it('blocks creating or promoting a user to the full administrador profile via API', function (): void {
    $admin = User::factory()->create();
    $admin->assignRole('administrador');

    $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/users', [
            'name' => 'Outro Admin',
            'email' => 'outro-admin@condo360.test',
            'password' => 'segredo123',
            'role' => 'administrador',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['role']);

    $target = User::factory()->create();
    $target->assignRole('morador');

    $this->actingAs($admin, 'sanctum')
        ->patchJson("/api/v1/users/{$target->id}", [
            'role' => 'administrador',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['role']);
});

it('forbids non-Administrador profiles from managing users', function (string $role): void {
    $user = User::factory()->create();
    $user->assignRole($role);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/users')
        ->assertForbidden();

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/users', [
            'name' => 'Novo Usuário',
            'email' => 'novo@condo360.test',
            'password' => 'segredo123',
            'role' => 'morador',
        ])
        ->assertForbidden();
})->with(['administradora_condominio', 'sindico', 'morador']);
