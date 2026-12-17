<?php

use App\Models\Condominium;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('modulos de convivencia funcionam com permissoes reais de morador e gestao', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Parque Sorriso',
        'code' => 'PRQ-SOR',
        'city' => 'São Paulo',
    ]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    $morador = User::factory()->create(['condominium_id' => $condo->id]);
    $morador->assignRole('morador');

    // 1. Telefones úteis: morador não pode cadastrar, síndico pode e morador visualiza
    $this->actingAs($morador, 'sanctum')
        ->postJson('/api/v1/useful-contacts', [
            'name' => 'Portaria 24h',
            'category' => 'Portaria',
            'phone' => '(11) 99999-0000',
        ])
        ->assertForbidden();

    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/useful-contacts', [
            'name' => 'Portaria 24h',
            'category' => 'Portaria',
            'phone' => '(11) 99999-0000',
            'hours' => '24 horas',
            'is_emergency' => true,
        ])
        ->assertCreated();

    $this->actingAs($morador, 'sanctum')
        ->getJson('/api/v1/useful-contacts')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.name', 'Portaria 24h');

    // 2. Registro de ocorrência: morador registra, síndico responde e morador recebe notificação
    $occRes = $this->actingAs($morador, 'sanctum')
        ->postJson('/api/v1/occurrences', [
            'category' => 'Barulho',
            'title' => 'Som alto após 22h',
            'description' => 'Música alta no 5º andar.',
            'location' => 'Bloco A · 5º andar',
            'occurred_at' => now()->toDateString(),
        ])
        ->assertCreated();

    $occId = $occRes->json('data.id');

    $this->actingAs($sindico, 'sanctum')
        ->patchJson("/api/v1/occurrences/{$occId}", [
            'status' => 'resolvida',
            'management_response' => 'Portaria orientou a unidade.',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'resolvida');

    // 3. Solicitar mudança: morador solicita, síndico aprova
    $moveRes = $this->actingAs($morador, 'sanctum')
        ->postJson('/api/v1/move-requests', [
            'type' => 'entrada',
            'move_date' => now()->addDays(5)->toDateString(),
            'time_slot' => '08:00 - 12:00',
            'carrier_name' => 'Mudanças Express',
        ])
        ->assertCreated();

    $moveId = $moveRes->json('data.id');

    $this->actingAs($sindico, 'sanctum')
        ->patchJson("/api/v1/move-requests/{$moveId}", [
            'status' => 'aprovada',
            'management_notes' => 'Elevador de serviço reservado.',
        ])
        ->assertOk()
        ->assertJsonPath('data.status', 'aprovada');

    // Morador não pode excluir solicitação já aprovada
    $this->actingAs($morador, 'sanctum')
        ->deleteJson("/api/v1/move-requests/{$moveId}")
        ->assertUnprocessable();
});
