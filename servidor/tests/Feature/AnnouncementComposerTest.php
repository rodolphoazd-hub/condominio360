<?php

use App\Models\Condominium;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('formulario rico de comunicado calcula audiencia real por bloco e persiste campos completos', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Parque Sorriso',
        'code' => 'PRQ-SOR',
        'city' => 'São Paulo',
    ]);

    $unitA = Unit::query()->create([
        'condominium_id' => $condo->id,
        'code' => 'Bloco A · 101',
        'block' => 'Bloco A',
        'number' => '101',
    ]);
    $unitB = Unit::query()->create([
        'condominium_id' => $condo->id,
        'code' => 'Bloco B · 201',
        'block' => 'Bloco B',
        'number' => '201',
    ]);

    $sindico = User::factory()->create(['condominium_id' => $condo->id]);
    $sindico->assignRole('sindico');

    $moradorA = User::factory()->create(['condominium_id' => $condo->id, 'unit_id' => $unitA->id]);
    $moradorA->assignRole('morador');

    $moradorB = User::factory()->create(['condominium_id' => $condo->id, 'unit_id' => $unitB->id]);
    $moradorB->assignRole('morador');

    // Prévia de audiência filtrando apenas Bloco A
    $this->actingAs($sindico, 'sanctum')
        ->getJson('/api/v1/announcements/audience-preview?target_type=blocks&target_blocks[]=Bloco%20A')
        ->assertOk()
        ->assertJsonPath('units_count', 1)
        ->assertJsonPath('people_count', 1)
        ->assertJsonPath('emails_count', 1)
        ->assertJsonPath('available_blocks', ['Bloco A', 'Bloco B']);

    // Publicação completa usando modelo de falta de água
    $this->actingAs($sindico, 'sanctum')
        ->postJson('/api/v1/announcements', [
            'condominium_id' => $condo->id,
            'title' => 'Interrupção no fornecimento de água',
            'body' => 'Haverá interrupção no fornecimento de água amanhã das 08h às 12h.',
            'category' => 'Manutenção',
            'target_type' => 'blocks',
            'target_blocks' => ['Bloco A'],
            'channels' => ['app', 'email'],
            'pinned' => true,
            'require_read_confirmation' => true,
        ])
        ->assertCreated()
        ->assertJsonPath('data.category', 'Manutenção')
        ->assertJsonPath('data.target_type', 'blocks')
        ->assertJsonPath('data.require_read_confirmation', true);

    // Morador A recebeu notificação, Morador B não recebeu (segmentação por bloco)
    expect($moradorA->fresh()->unreadNotifications()->count())->toBe(1);
    expect($moradorB->fresh()->unreadNotifications()->count())->toBe(0);
});
