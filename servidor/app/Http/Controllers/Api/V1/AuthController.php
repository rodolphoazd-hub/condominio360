<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Condominium;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
            'device_name' => ['sometimes', 'string', 'max:120'],
        ]);

        /** @var User|null $user */
        $user = User::query()
            ->with(['condominium', 'unit'])
            ->where('email', $credentials['email'])
            ->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            throw ValidationException::withMessages([
                'email' => ['As credenciais informadas são inválidas.'],
            ]);
        }

        $device = $credentials['device_name'] ?? 'web';
        $accessToken = $user->createToken($device, ['*'])->plainTextToken;
        $notificationsToken = $user->createToken($device.':notifications', ['notifications:read'])->plainTextToken;

        return response()->json([
            'token_type' => 'Bearer',
            'access_token' => $accessToken,
            'notifications_token' => $notificationsToken,
            'user' => $this->serializeUser($user),
        ]);
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $user->load(['condominium', 'unit']);

        return response()->json($this->serializeUser($user));
    }

    public function logout(Request $request): JsonResponse
    {
        $request->user()?->currentAccessToken()?->delete();

        return response()->json(['message' => 'Sessão encerrada com sucesso.']);
    }

    /** @return array<string, mixed> */
    private function serializeUser(User $user): array
    {
        $condominiums = $user->canSwitchCondominium()
            ? Condominium::query()->orderBy('name')->get(['id', 'name', 'code', 'city'])
            : ($user->condominium ? collect([$user->condominium->only(['id', 'name', 'code', 'city'])]) : collect());

        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'avatar_url' => $user->avatar_path ? url('storage/'.$user->avatar_path) : null,
            'two_factor' => [
                'enabled' => $user->two_factor_confirmed_at !== null,
                'method' => $user->two_factor_method,
            ],
            'roles' => $user->getRoleNames()->values(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'condominium' => $user->condominium?->only(['id', 'name', 'code', 'city']),
            'unit' => $user->unit?->only(['id', 'code', 'block', 'number']),
            'condominiums' => $condominiums->values(),
        ];
    }
}
