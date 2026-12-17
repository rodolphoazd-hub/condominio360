<?php

use App\Models\Condominium;
use App\Models\Unit;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('morador pode cadastrar carro e bicicleta sem placa e gerenciar apenas os seus', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Residencial Atlântico',
        'code' => 'RES-ATL',
        'city' => 'Rio de Janeiro',
    ]);

    $unitA = Unit::query()->create([
        'condominium_id' => $condo->id,
        'code' => 'Bloco A · 804',
        'block' => 'Bloco A',
        'number' => '804',
    ]);

    $unitB = Unit::query()->create([
        'condominium_id' => $condo->id,
        'code' => 'Bloco A · 805',
        'block' => 'Bloco A',
        'number' => '805',
    ]);

    $residentA = User::factory()->create([
        'condominium_id' => $condo->id,
        'unit_id' => $unitA->id,
    ]);
    $residentA->assignRole('morador');

    $residentB = User::factory()->create([
        'condominium_id' => $condo->id,
        'unit_id' => $unitB->id,
    ]);
    $residentB->assignRole('morador');

    // Carro sem placa deve falhar (422)
    $this->actingAs($residentA, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'carro',
            'brand' => 'Toyota',
            'model' => 'Corolla',
            'color' => 'Prata',
        ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['plate']);

    // Carro com placa funciona e normaliza placa em maiúsculas
    $carResponse = $this->actingAs($residentA, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'carro',
            'brand' => 'Toyota',
            'model' => 'Corolla',
            'color' => 'Prata',
            'plate' => 'abc1d23',
            'parking_spot' => 'G1-14',
        ])
        ->assertCreated()
        ->assertJsonPath('data.plate', 'ABC1D23')
        ->assertJsonPath('data.unit.code', 'Bloco A · 804');

    $carId = $carResponse->json('data.id');

    // Bicicleta sem placa funciona
    $this->actingAs($residentA, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'bicicleta',
            'brand' => 'Caloi',
            'model' => 'Moab Aro 29',
            'color' => 'Preta',
            'parking_spot' => 'Bicicletário B2',
        ])
        ->assertCreated()
        ->assertJsonPath('data.type', 'bicicleta')
        ->assertJsonPath('data.plate', null);

    // Morador B não vê nem pode excluir veículo do Morador A
    $this->actingAs($residentB, 'sanctum')
        ->getJson('/api/v1/vehicles')
        ->assertOk()
        ->assertJsonCount(0, 'data');

    $this->actingAs($residentB, 'sanctum')
        ->deleteJson("/api/v1/vehicles/{$carId}")
        ->assertForbidden();

    // Morador A consegue excluir seu próprio veículo
    $this->actingAs($residentA, 'sanctum')
        ->deleteJson("/api/v1/vehicles/{$carId}")
        ->assertOk();

    expect(Vehicle::query()->find($carId))->toBeNull();
});
