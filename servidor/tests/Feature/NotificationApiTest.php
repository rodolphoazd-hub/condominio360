<?php

use App\Models\Condominium;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

test('publicacao de comunicado gera notificacao real e permite marcar como lida', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Residencial Atlântico',
        'code' => 'RES-ATL',
        'city' => 'Rio de Janeiro',
    ]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    $morador = User::factory()->create(['condominium_id' => $condo->id]);
    $morador->assignRole('morador');

    // Síndico publica comunicado
    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/announcements', [
            'condominium_id' => $condo->id,
            'title' => 'Manutenção dos elevadores',
            'body' => 'Elevador social passará por vistoria amanhã às 9h.',
            'audience' => 'all',
            'pinned' => true,
        ])
        ->assertCreated();

    // Morador recebe notificação real na lista e no contador
    $listResponse = $this->actingAs($morador, 'sanctum')
        ->getJson('/api/v1/notifications')
        ->assertOk()
        ->assertJsonPath('unread_count', 1)
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.title', 'Novo comunicado: Manutenção dos elevadores');

    $notificationId = (string) $listResponse->json('data.0.id');

    // Token dedicado notifications:read consulta contagem e última notificação
    Sanctum::actingAs($morador, ['notifications:read']);
    $this->getJson('/api/v1/notifications/unread-count')
        ->assertOk()
        ->assertJsonPath('unread_count', 1)
        ->assertJsonPath('latest.id', $notificationId);

    // Marcar individual como lida
    $this->actingAs($morador, 'sanctum')
        ->patchJson("/api/v1/notifications/{$notificationId}/read")
        ->assertOk()
        ->assertJsonPath('unread_count', 0);

    // Nova notificação e marcar todas como lidas
    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/announcements', [
            'condominium_id' => $condo->id,
            'title' => 'Assembleia ordinária',
            'body' => 'Convocação para o dia 25.',
            'audience' => 'all',
        ])
        ->assertCreated();

    $this->actingAs($morador, 'sanctum')
        ->postJson('/api/v1/notifications/read-all')
        ->assertOk()
        ->assertJsonPath('unread_count', 0);
});
