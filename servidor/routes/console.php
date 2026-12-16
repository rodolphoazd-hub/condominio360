<?php

use App\Models\User;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Artisan::command('condo360:create-admin {name} {email} {password}', function (string $name, string $email, string $password): void {
    $user = User::query()->updateOrCreate(
        ['email' => $email],
        [
            'name' => $name,
            'password' => $password,
            'condominium_id' => null,
            'unit_id' => null,
        ],
    );

    $user->syncRoles(['administrador']);

    $this->info("Administrador criado/atualizado com sucesso: {$user->email}");
})->purpose('Cria ou atualiza um usuário Administrador (perfil full) no Condo360');
