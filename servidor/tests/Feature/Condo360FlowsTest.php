<?php

use App\Models\CommonArea;
use App\Models\Condominium;
use App\Models\User;
use Database\Seeders\Condo360Seeder;

beforeEach(function (): void {
    $this->seed(Condo360Seeder::class);
});

it('FL-01: allows morador to open a ticket and isolates other users tickets', function (): void {
    $morador = User::query()->where('email', 'morador@condo360.test')->firstOrFail();

    $response = $this->actingAs($morador, 'sanctum')->postJson('/api/v1/tickets', [
        'title' => 'Vazamento na garagem subsolo',
        'category' => 'Hidráulica',
        'priority' => 'alta',
        'description' => 'Goteira próxima à vaga 42.',
    ]);

    $response->assertCreated()
        ->assertJsonPath('data.status', 'aberto')
        ->assertJsonPath('data.title', 'Vazamento na garagem subsolo');

    $list = $this->actingAs($morador, 'sanctum')->getJson('/api/v1/tickets')->assertOk();
    $authorIds = collect($list->json('data'))->pluck('author_id')->unique()->all();
    expect($authorIds)->toBe([$morador->id]);
});

it('FL-02: enforces announcement audience segmentation on the backend', function (): void {
    $sindico = User::query()->where('email', 'sindico@condo360.test')->firstOrFail();
    $morador = User::query()->where('email', 'morador@condo360.test')->firstOrFail();

    $this->actingAs($sindico, 'sanctum')->postJson('/api/v1/announcements', [
        'condominium_id' => $sindico->condominium_id,
        'title' => 'Nota restrita da gestão',
        'body' => 'Somente síndico e administradora devem ler.',
        'audience' => 'management',
        'pinned' => false,
    ])->assertCreated();

    $moradorList = $this->actingAs($morador, 'sanctum')->getJson('/api/v1/announcements')->assertOk();
    $titles = collect($moradorList->json('data'))->pluck('title')->all();

    expect($titles)->not->toContain('Nota restrita da gestão');
});

it('FL-03: creates a reservation and blocks duplicate slot with 409 conflict', function (): void {
    $morador = User::query()->where('email', 'morador@condo360.test')->firstOrFail();
    $area = CommonArea::query()->where('condominium_id', $morador->condominium_id)->firstOrFail();
    $date = now()->addDays(15)->toDateString();

    $payload = [
        'common_area_id' => $area->id,
        'reservation_date' => $date,
        'time_slot' => '14:00 - 18:00',
    ];

    $this->actingAs($morador, 'sanctum')
        ->postJson('/api/v1/reservations', $payload)
        ->assertCreated();

    $this->actingAs($morador, 'sanctum')
        ->postJson('/api/v1/reservations', $payload)
        ->assertStatus(409);
});

it('FL-04: allows sindico to create a maintenance order and update its status', function (): void {
    $sindico = User::query()->where('email', 'sindico@condo360.test')->firstOrFail();
    $condo = Condominium::query()->findOrFail($sindico->condominium_id);

    $created = $this->actingAs($sindico, 'sanctum')->postJson('/api/v1/maintenance-orders', [
        'condominium_id' => $condo->id,
        'type' => 'preventiva',
        'title' => 'Revisão do gerador',
        'description' => 'Teste de carga e troca de óleo.',
        'assignee_name' => 'GeraMax',
        'due_date' => now()->addDays(10)->toDateString(),
        'is_public' => true,
    ])->assertCreated();

    $orderId = $created->json('data.id');

    $this->actingAs($sindico, 'sanctum')
        ->patchJson("/api/v1/maintenance-orders/{$orderId}", ['status' => 'em_execucao'])
        ->assertOk()
        ->assertJsonPath('data.status', 'em_execucao');
});
