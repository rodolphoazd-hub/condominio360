<?php

use App\Models\Condominium;
use App\Models\User;

it('allows Administradora do Condomínio to create matrix and common areas only for her own condominium', function (): void {
    $condoA = Condominium::query()->create(['name' => 'Condo A', 'code' => 'CA-10', 'city' => 'SP', 'units_count' => 0]);
    $condoB = Condominium::query()->create(['name' => 'Condo B', 'code' => 'CB-20', 'city' => 'SP', 'units_count' => 0]);

    $administradora = User::factory()->create(['condominium_id' => $condoA->id]);
    $administradora->assignRole('administradora_condominio');

    $this->actingAs($administradora, 'sanctum')
        ->postJson('/api/v1/matrix/generate', [
            'blocks' => ['Bloco A', 'Bloco B'],
            'floors_per_block' => 2,
            'units_per_floor' => 2,
            'matrix_notes' => 'Torre residencial padrão.',
        ])
        ->assertCreated()
        ->assertJsonPath('condominium.units_count', 8)
        ->assertJsonPath('condominium.blocks_count', 2);

    $this->actingAs($administradora, 'sanctum')
        ->postJson('/api/v1/matrix/areas', [
            'name' => 'Salão de Festas',
            'capacity' => 60,
            'opening_hours' => '09:00 às 22:00',
        ])
        ->assertCreated()
        ->assertJsonPath('data.condominium_id', $condoA->id);

    // Cross-condominium attempt must be forbidden
    $this->actingAs($administradora, 'sanctum')
        ->postJson('/api/v1/matrix/generate', [
            'condominium_id' => $condoB->id,
            'blocks' => ['Torre X'],
            'floors_per_block' => 1,
            'units_per_floor' => 1,
        ])
        ->assertForbidden();
});

it('forbids Sindico and Morador from accessing or creating the condominium matrix', function (string $role): void {
    $condo = Condominium::query()->create(['name' => 'Condo Restrito', 'code' => 'CR-01', 'city' => 'SP', 'units_count' => 0]);

    $user = User::factory()->create(['condominium_id' => $condo->id]);
    $user->assignRole($role);

    $this->actingAs($user, 'sanctum')
        ->getJson('/api/v1/matrix')
        ->assertForbidden();

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/matrix/generate', [
            'blocks' => ['Bloco A'],
            'floors_per_block' => 2,
            'units_per_floor' => 2,
        ])
        ->assertForbidden();

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/matrix/areas', [
            'name' => 'Churrasqueira',
            'capacity' => 20,
            'opening_hours' => '10:00 às 20:00',
        ])
        ->assertForbidden();
})->with(['sindico', 'morador']);
