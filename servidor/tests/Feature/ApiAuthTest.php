<?php

use App\Models\User;
use Spatie\Permission\Models\Role;

it('returns ok from the v1 health endpoint', function (): void {
    $this->getJson('/api/v1/health')
        ->assertOk()
        ->assertJson([
            'status' => 'ok',
            'service' => 'condo360-api',
        ]);
});

it('issues bearer access and notifications:read tokens on login with spatie roles', function (): void {
    $role = Role::findOrCreate('sindico', 'web');
    $user = User::factory()->create([
        'email' => 'sindico@condo360.test',
        'password' => 'secret1234',
    ]);
    $user->assignRole($role);

    $response = $this->postJson('/api/v1/auth/login', [
        'email' => 'sindico@condo360.test',
        'password' => 'secret1234',
        'device_name' => 'web',
    ]);

    $response->assertOk()
        ->assertJsonPath('token_type', 'Bearer')
        ->assertJsonPath('user.roles.0', 'sindico');

    $notificationsToken = $response->json('notifications_token');

    $this->withToken($notificationsToken)
        ->getJson('/api/v1/notifications/unread-count')
        ->assertOk()
        ->assertJson(['unread_count' => 0]);
});

it('allows registered resident to sign in with a 6-digit email code', function (): void {
    $morador = User::factory()->create(['email' => 'morador-code@condo360.test']);
    $morador->assignRole('morador');

    $this->postJson('/api/v1/auth/resident-code/request', [
        'email' => $morador->email,
    ])->assertOk();

    $code = (string) $morador->fresh()->two_factor_email_code;
    expect(strlen($code))->toBe(6);

    $this->postJson('/api/v1/auth/resident-code/verify', [
        'email' => $morador->email,
        'code' => $code,
    ])
        ->assertOk()
        ->assertJsonPath('token_type', 'Bearer')
        ->assertJsonPath('user.email', $morador->email);
});
