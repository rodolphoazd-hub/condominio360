<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Condominium;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function register(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:8'],
            'role' => ['required', 'in:administrador,administradora_condominio,sindico,morador'],
            'condominium_id' => ['nullable', 'integer', 'exists:condominiums,id'],
            'condominium_name' => ['nullable', 'string', 'max:160'],
            'condominium_city' => ['nullable', 'string', 'max:120'],
            'device_name' => ['sometimes', 'string', 'max:120'],
        ]);

        $user = DB::transaction(function () use ($validated): User {
            $condominiumId = $validated['condominium_id'] ?? null;

            if (! $condominiumId && ! empty($validated['condominium_name'])) {
                $condo = Condominium::query()->create([
                    'name' => $validated['condominium_name'],
                    'code' => strtoupper(Str::slug($validated['condominium_name'])).'-'.random_int(100, 999),
                    'city' => $validated['condominium_city'] ?? 'Não informada',
                    'units_count' => 0,
                ]);
                $condominiumId = $condo->id;
            }

            $isMultiCondo = in_array($validated['role'], ['administrador', 'administradora_condominio'], true);

            /** @var User $created */
            $created = User::query()->create([
                'name' => $validated['name'],
                'email' => $validated['email'],
                'password' => $validated['password'],
                'condominium_id' => $isMultiCondo ? null : $condominiumId,
            ]);

            $created->assignRole($validated['role']);

            return $created->load(['condominium', 'unit']);
        });

        $device = $validated['device_name'] ?? 'web';
        $accessToken = $user->createToken($device, ['*'])->plainTextToken;
        $notificationsToken = $user->createToken($device.':notifications', ['notifications:read'])->plainTextToken;

        return response()->json([
            'token_type' => 'Bearer',
            'access_token' => $accessToken,
            'notifications_token' => $notificationsToken,
            'user' => $this->serializeUser($user),
        ], 201);
    }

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
            'roles' => $user->getRoleNames()->values(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'condominium' => $user->condominium?->only(['id', 'name', 'code', 'city']),
            'unit' => $user->unit?->only(['id', 'code', 'block', 'number']),
            'condominiums' => $condominiums->values(),
        ];
    }
}
