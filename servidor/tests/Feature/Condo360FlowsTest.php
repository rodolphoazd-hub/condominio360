<?php

use App\Models\CommonArea;
use App\Models\Condominium;
use App\Models\Unit;
use App\Models\User;

it('registers a real user using roles created by migrations', function (): void {
    $response = $this->postJson('/api/v1/auth/register', [
        'name' => 'Ana Gestora',
        'email' => 'ana@gestao.test',
        'password' => 'segredo123',
        'role' => 'sindico',
        'condominium_name' => 'Condomínio Central',
        'condominium_city' => 'São Paulo - SP',
    ]);

    $response->assertCreated()
        ->assertJsonPath('token_type', 'Bearer')
        ->assertJsonPath('user.roles.0', 'sindico')
        ->assertJsonPath('user.condominium.name', 'Condomínio Central');
});

it('FL-01: allows morador to open a ticket and isolates other users tickets', function (): void {
    $condo = Condominium::query()->create(['name' => 'Condo A', 'code' => 'CA-1', 'city' => 'SP', 'units_count' => 10]);
    $unit = Unit::query()->create(['condominium_id' => $condo->id, 'code' => 'A-101', 'block' => 'A', 'number' => '101']);

    $morador = User::factory()->create(['condominium_id' => $condo->id, 'unit_id' => $unit->id]);
    $morador->assignRole('morador');

    $outroMorador = User::factory()->create(['condominium_id' => $condo->id]);
    $outroMorador->assignRole('morador');

    $this->actingAs($outroMorador, 'sanctum')->postJson('/api/v1/tickets', [
        'title' => 'Chamado de terceiro',
        'category' => 'Elétrica',
        'priority' => 'baixa',
        'description' => 'Não deve aparecer para outro morador.',
    ])->assertCreated();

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
    $condo = Condominium::query()->create(['name' => 'Condo B', 'code' => 'CB-1', 'city' => 'SP', 'units_count' => 20]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    $morador = User::factory()->create(['condominium_id' => $condo->id]);
    $morador->assignRole('morador');

    $this->actingAs($sindico, 'sanctum')->postJson('/api/v1/announcements', [
        'condominium_id' => $condo->id,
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
    $condo = Condominium::query()->create(['name' => 'Condo C', 'code' => 'CC-1', 'city' => 'SP', 'units_count' => 30]);
    $area = CommonArea::query()->create([
        'condominium_id' => $condo->id,
        'name' => 'Salão',
        'capacity' => 50,
        'opening_hours' => '09:00 às 22:00',
    ]);

    $morador = User::factory()->create(['condominium_id' => $condo->id]);
    $morador->assignRole('morador');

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
    $condo = Condominium::query()->create(['name' => 'Condo D', 'code' => 'CD-1', 'city' => 'SP', 'units_count' => 40]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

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
