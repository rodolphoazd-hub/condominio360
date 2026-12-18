<?php

use App\Models\Condominium;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

test('registra auditoria por condomínio e isola os logs entre tenants', function (): void {
    $condoA = Condominium::query()->create([
        'name' => 'Residencial Aurora',
        'code' => 'AUR-001',
        'city' => 'São Paulo',
    ]);
    $condoB = Condominium::query()->create([
        'name' => 'Edifício Horizonte',
        'code' => 'HOR-002',
        'city' => 'Campinas',
    ]);

    $managerA = User::factory()->create(['condominium_id' => $condoA->id]);
    $managerA->assignRole('sindico');
    $managerB = User::factory()->create(['condominium_id' => $condoB->id]);
    $managerB->assignRole('sindico');

    $vehicleResponse = $this->actingAs($managerA, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'carro',
            'model' => 'Civic',
            'color' => 'Prata',
            'plate' => 'abc1d23',
        ])
        ->assertCreated();

    $vehicleId = $vehicleResponse->json('data.id');

    $this->actingAs($managerA, 'sanctum')
        ->patchJson("/api/v1/vehicles/{$vehicleId}", [
            'color' => 'Preto',
            'plate' => 'abc1d23',
        ])
        ->assertOk();

    $this->actingAs($managerA, 'sanctum')
        ->postJson('/api/v1/pets', [
            'name' => 'Rex',
            'species' => 'cachorro',
            'size' => 'medio',
        ])
        ->assertCreated();

    $this->actingAs($managerB, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'moto',
            'model' => 'CG 160',
            'color' => 'Vermelha',
            'plate' => 'xyz9k88',
        ])
        ->assertCreated();

    $responseA = $this->actingAs($managerA, 'sanctum')
        ->getJson('/api/v1/system/audit-logs')
        ->assertOk();

    $logsA = collect($responseA->json('data'));

    expect($logsA)->toHaveCount(3)
        ->and($logsA->pluck('condominium_id')->unique()->values()->all())->toBe([$condoA->id])
        ->and($logsA->pluck('action')->all())->toContain('vehicle.created', 'vehicle.updated', 'pet.created')
        ->and($responseA->json('modules'))->toContain('Veículos', 'Pets')
        ->and($logsA->pluck('description')->implode(' '))->not->toContain('CG 160');

    $updatedLog = $logsA->firstWhere('action', 'vehicle.updated');

    expect($updatedLog)->not->toBeNull()
        ->and($updatedLog['metadata']['changed_labels'])->toContain('cor')
        ->and($updatedLog['target_type'])->toBe(Vehicle::class)
        ->and($updatedLog['target_id'])->toBe($vehicleId);

    // Mesmo informando outro condomínio, o síndico permanece restrito ao seu tenant.
    $this->actingAs($managerA, 'sanctum')
        ->getJson('/api/v1/system/audit-logs?condominium_id='.$condoB->id)
        ->assertOk()
        ->assertJsonCount(3, 'data');

    $this->actingAs($managerA, 'sanctum')
        ->getJson('/api/v1/system/audit-logs?module=Pets')
        ->assertOk()
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.action', 'pet.created');

    $responseB = $this->actingAs($managerB, 'sanctum')
        ->getJson('/api/v1/system/audit-logs')
        ->assertOk();

    expect($responseB->json('data'))->toHaveCount(1)
        ->and($responseB->json('data.0.condominium_id'))->toBe($condoB->id)
        ->and($responseB->json('data.0.action'))->toBe('vehicle.created');
});

test('administrador consulta logs de todos os condomínios e filtra por tenant', function (): void {
    $condoA = Condominium::query()->create([
        'name' => 'Residencial Aurora',
        'code' => 'AUR-001',
        'city' => 'São Paulo',
    ]);
    $condoB = Condominium::query()->create([
        'name' => 'Edifício Horizonte',
        'code' => 'HOR-002',
        'city' => 'Campinas',
    ]);

    $admin = User::factory()->create(['condominium_id' => null]);
    $admin->assignRole('administrador');
    $managerA = User::factory()->create(['condominium_id' => $condoA->id]);
    $managerA->assignRole('sindico');
    $managerB = User::factory()->create(['condominium_id' => $condoB->id]);
    $managerB->assignRole('sindico');

    $this->actingAs($managerA, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'carro',
            'model' => 'Onix',
            'color' => 'Branco',
            'plate' => 'aur1a23',
        ])
        ->assertCreated();

    $this->actingAs($managerB, 'sanctum')
        ->postJson('/api/v1/vehicles', [
            'type' => 'carro',
            'model' => 'HB20',
            'color' => 'Azul',
            'plate' => 'hor4b56',
        ])
        ->assertCreated();

    $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/system/audit-logs')
        ->assertOk()
        ->assertJsonCount(2, 'data');

    $responseB = $this->actingAs($admin, 'sanctum')
        ->getJson('/api/v1/system/audit-logs?condominium_id='.$condoB->id.'&module=Veículos')
        ->assertOk()
        ->assertJsonCount(1, 'data');

    expect($responseB->json('data.0.condominium_id'))->toBe($condoB->id)
        ->and($responseB->json('data.0.description'))->toContain('HB20');
});

test('registra logs de segurança, usuários e ACL com vínculo ao tenant', function (): void {
    $condo = Condominium::query()->create([
        'name' => 'Residencial Aurora',
        'code' => 'AUR-001',
        'city' => 'São Paulo',
    ]);

    $sindico = User::factory()->create([
        'condominium_id' => $condo->id,
        'email' => 'sindico@aurora.test',
    ]);
    $sindico->assignRole('sindico');

    $this->postJson('/api/v1/auth/login', [
        'email' => 'sindico@aurora.test',
        'password' => 'password',
    ])->assertOk();

    $this->assertDatabaseHas('audit_logs', [
        'condominium_id' => $condo->id,
        'user_id' => $sindico->id,
        'module' => 'Segurança',
        'action' => 'auth.login',
    ]);

    $admin = User::factory()->create(['condominium_id' => null]);
    $admin->assignRole('administrador');

    $created = $this->actingAs($admin, 'sanctum')
        ->postJson('/api/v1/users', [
            'name' => 'Maria Moradora',
            'email' => 'maria@aurora.test',
            'password' => 'password123',
            'role' => 'morador',
            'condominium_id' => $condo->id,
        ])
        ->assertCreated();

    $userId = $created->json('data.id');

    $this->assertDatabaseHas('audit_logs', [
        'condominium_id' => $condo->id,
        'user_id' => $admin->id,
        'module' => 'Usuários',
        'action' => 'user.created',
        'target_id' => $userId,
    ]);

    $this->actingAs($admin, 'sanctum')
        ->patchJson("/api/v1/users/{$userId}", [
            'role' => 'sindico',
            'condominium_id' => $condo->id,
        ])
        ->assertOk();

    $this->assertDatabaseHas('audit_logs', [
        'condominium_id' => $condo->id,
        'module' => 'Usuários',
        'action' => 'user.updated',
        'target_id' => $userId,
    ]);

    $this->actingAs($admin, 'sanctum')
        ->deleteJson("/api/v1/users/{$userId}")
        ->assertOk();

    $this->assertDatabaseHas('audit_logs', [
        'condominium_id' => $condo->id,
        'module' => 'Usuários',
        'action' => 'user.deleted',
        'target_id' => $userId,
    ]);

    $this->actingAs($admin, 'sanctum')
        ->putJson('/api/v1/acl/roles/morador', [
            'permissions' => ['announcements.view', 'tickets.view'],
        ])
        ->assertOk();

    $this->assertDatabaseHas('audit_logs', [
        'user_id' => $admin->id,
        'module' => 'ACL',
        'action' => 'acl.role_updated',
    ]);
});
