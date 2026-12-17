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

    // Síndico atualiza dados completos do condomínio e a convenção
    $this->actingAs($sindico, 'sanctum')
        ->patchJson('/api/v1/system/condominium', [
            'name' => 'Parque Sorriso Residence',
            'short_name' => 'Parque Sorriso',
            'city' => 'São Paulo',
            'state' => 'sp',
            'zip_code' => '01310-100',
            'ibge_code' => '3550308',
            'cnpj' => '12.345.678/0001-99',
            'building_type' => 'vertical',
            'municipal_registration' => '987654-1',
            'land_area_m2' => 4500.5,
            'address' => 'Av. Paulista, 1000',
            'contact_name' => 'Maria Silva',
            'phone' => '(11) 3333-2222',
            'email' => 'contato@parquesorriso.com.br',
            'billing_due_day' => 10,
            'reserve_fund_percent' => 10,
            'individual_utilities' => ['agua', 'gas'],
        ])
        ->assertOk()
        ->assertJsonPath('data.cnpj', '12.345.678/0001-99')
        ->assertJsonPath('data.state', 'SP')
        ->assertJsonPath('data.billing_due_day', 10)
        ->assertJsonPath('data.individual_utilities', ['agua', 'gas']);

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
