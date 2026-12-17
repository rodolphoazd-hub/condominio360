<?php

use App\Models\Condominium;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('sistema permite editar condominio e convencao e registra auditoria real', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Parque Sorriso',
        'code' => 'PRQ-SOR',
        'city' => 'São Paulo',
    ]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    $morador = User::factory()->create(['condominium_id' => $condo->id]);
    $morador->assignRole('morador');

    // Morador não pode editar condomínio nem consultar auditoria
    $this->actingAs($morador, 'sanctum')
        ->patchJson('/api/v1/system/condominium', ['name' => 'Outro', 'city' => 'SP'])
        ->assertForbidden();

    $this->actingAs($morador, 'sanctum')
        ->getJson('/api/v1/system/audit-logs')
        ->assertForbidden();

    // Síndico atualiza dados do condomínio e a convenção
    $this->actingAs($sindico, 'sanctum')
        ->patchJson('/api/v1/system/condominium', [
            'name' => 'Parque Sorriso Residence',
            'city' => 'São Paulo',
            'cnpj' => '12.345.678/0001-99',
            'address' => 'Av. Paulista, 1000',
            'phone' => '(11) 3333-2222',
        ])
        ->assertOk()
        ->assertJsonPath('data.cnpj', '12.345.678/0001-99');

    $this->actingAs($sindico, 'sanctum')
        ->patchJson('/api/v1/system/convention', [
            'convention_text' => 'Art. 1º — O condomínio destina-se a fins residenciais.',
            'internal_rules_text' => 'Horário de silêncio das 22h às 08h.',
        ])
        ->assertOk();

    // Morador consegue ler a convenção atualizada
    $this->actingAs($morador, 'sanctum')
        ->getJson('/api/v1/system/condominium')
        ->assertOk()
        ->assertJsonPath('data.internal_rules_text', 'Horário de silêncio das 22h às 08h.');

    // Auditoria contém os dois registros reais
    $this->actingAs($sindico, 'sanctum')
        ->getJson('/api/v1/system/audit-logs')
        ->assertOk()
        ->assertJsonCount(2, 'data');
});
