<?php

use App\Models\User;
use App\Support\Totp;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

it('uploads and deletes profile avatar photo', function (): void {
    Storage::fake('public');
    $user = User::factory()->create();
    $user->assignRole('sindico');

    $file = UploadedFile::fake()->create('avatar.png', 100, 'image/png');

    $this->actingAs($user, 'sanctum')
        ->post('/api/v1/profile/photo', ['photo' => $file], ['Accept' => 'application/json'])
        ->assertOk()
        ->assertJsonStructure(['avatar_url', 'message']);

    $user->refresh();
    expect($user->avatar_path)->not->toBeNull();
    Storage::disk('public')->assertExists($user->avatar_path);

    $this->actingAs($user, 'sanctum')
        ->deleteJson('/api/v1/profile/photo')
        ->assertOk()
        ->assertJsonPath('avatar_url', null);

    expect($user->fresh()->avatar_path)->toBeNull();
});

it('enables and disables two-factor authentication via authenticator app and email', function (): void {
    $user = User::factory()->create();
    $user->assignRole('sindico');

    // App TOTP setup + confirm
    $setup = $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/profile/two-factor/app/setup')
        ->assertOk()
        ->assertJsonStructure(['secret', 'otpauth_url']);

    $secret = (string) $setup->json('secret');
    $validCode = Totp::codeForTimestamp($secret, time());

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/profile/two-factor/app/confirm', ['code' => '000000'])
        ->assertUnprocessable();

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/profile/two-factor/app/confirm', ['code' => $validCode])
        ->assertOk()
        ->assertJsonPath('two_factor.enabled', true)
        ->assertJsonPath('two_factor.method', 'app');

    // Disable 2FA
    $this->actingAs($user, 'sanctum')
        ->deleteJson('/api/v1/profile/two-factor')
        ->assertOk()
        ->assertJsonPath('two_factor.enabled', false);

    // Email 2FA setup + confirm
    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/profile/two-factor/email/setup')
        ->assertOk();

    $emailCode = (string) $user->fresh()->two_factor_email_code;

    $this->actingAs($user, 'sanctum')
        ->postJson('/api/v1/profile/two-factor/email/confirm', ['code' => $emailCode])
        ->assertOk()
        ->assertJsonPath('two_factor.enabled', true)
        ->assertJsonPath('two_factor.method', 'email');
});
