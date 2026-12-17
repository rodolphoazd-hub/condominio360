<?php

use App\Models\Condominium;
use App\Models\User;

it('allows only Administrador to read and update profile ACL permissions and enforces changes immediately', function (): void {
    $admin = User::factory()->create();
    $admin->assignRole('administrador');

    $condo = Condominium::query()->create([
        'name' => 'Residencial ACL',
        'code' => 'ACL-01',
        'city' => 'São Paulo - SP',
        'units_count' => 20,
    ]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    // Read ACL catalog as Administrador
    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/acl')
        ->assertOk()
        ->assertJsonStructure(['catalog', 'roles']);

    // Revoke announcements.manage from sindico
    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/v1/acl/roles/sindico', [
            'permissions' => ['announcements.view', 'tickets.view'],
        ])
        ->assertOk()
        ->assertJsonPath('data.permissions', ['announcements.view', 'tickets.view']);

    // Sindico is now forbidden from publishing announcements
    $this->actingAs($sindico->fresh(), 'sanctum')
        ->postJson('/api/v1/announcements', [
            'condominium_id' => $condo->id,
            'title' => 'Aviso sem permissão',
            'body' => 'Deve retornar 403.',
            'audience' => 'all',
        ])
        ->assertForbidden();

    // Grant announcements.manage back to sindico
    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/v1/acl/roles/sindico', [
            'permissions' => ['announcements.view', 'announcements.manage'],
        ])
        ->assertOk();

    $this->actingAs($sindico->fresh(), 'sanctum')
        ->postJson('/api/v1/announcements', [
            'condominium_id' => $condo->id,
            'title' => 'Aviso autorizado',
            'body' => 'Agora deve funcionar.',
            'audience' => 'all',
        ])
        ->assertCreated();
});

it('forbids non-Administrador profiles from reading or modifying ACL', function (string $role): void {
    $user = User::factory()->create();
    $user->assignRole($role);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/acl')
        ->assertForbidden();

    $this->actingAs($user, 'sanctum')
        ->putJson('/api/v1/acl/roles/morador', [
            'permissions' => ['announcements.view'],
        ])
        ->assertForbidden();
})->with(['administradora_condominio', 'sindico', 'morador']);

it('rejects editing administrador role or granting users.manage to non-admin roles', function (): void {
    $admin = User::factory()->create();
    $admin->assignRole('administrador');

    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/v1/acl/roles/administrador', [
            'permissions' => ['announcements.view'],
        ])
        ->assertUnprocessable();

    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/v1/acl/roles/sindico', [
            'permissions' => ['users.manage'],
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['permissions.0']);
});
