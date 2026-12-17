<?php

use App\Models\Condominium;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('sindico pode cadastrar unidades, fornecedores, funcionarios e pets e morador e bloqueado nos cadastros de gestao', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Parque Sorriso',
        'code' => 'PRQ-SOR',
        'city' => 'São Paulo',
    ]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    $morador = User::factory()->create(['condominium_id' => $condo->id]);
    $morador->assignRole('morador');

    // Morador não pode cadastrar unidade, fornecedor ou funcionário
    $this->actingAs($morador, 'sanctum')->postJson('/api/v1/units', ['number' => '101'])->assertForbidden();
    $this->actingAs($morador, 'sanctum')->postJson('/api/v1/suppliers', [
        'name' => 'ElevaTech',
        'category' => 'Elevadores',
        'phone' => '(11) 3333-0000',
    ])->assertForbidden();
    $this->actingAs($morador, 'sanctum')->postJson('/api/v1/employees', [
        'name' => 'João Silva',
        'role_title' => 'Porteiro',
    ])->assertForbidden();

    // Síndico cadastra unidade
    $unitRes = $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/units', [
            'block' => 'Bloco B',
            'number' => '302',
        ])
        ->assertCreated()
        ->assertJsonPath('data.code', 'Bloco B · 302');

    $unitId = $unitRes->json('data.id');

    // Síndico cadastra fornecedor
    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/suppliers', [
            'name' => 'ElevaTech Serviços',
            'category' => 'Elevadores',
            'phone' => '(11) 3333-4444',
        ])
        ->assertCreated()
        ->assertJsonPath('data.name', 'ElevaTech Serviços');

    // Síndico cadastra funcionário
    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/employees', [
            'name' => 'Carlos Portaria',
            'role_title' => 'Porteiro',
            'shift' => 'Noite',
        ])
        ->assertCreated()
        ->assertJsonPath('data.role_title', 'Porteiro');

    // Síndico cadastra pet vinculado à unidade
    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/pets', [
            'unit_id' => $unitId,
            'name' => 'Thor',
            'species' => 'cachorro',
            'breed' => 'Golden Retriever',
            'size' => 'grande',
            'vaccinated' => true,
        ])
        ->assertCreated()
        ->assertJsonPath('data.unit.code', 'Bloco B · 302');
});
