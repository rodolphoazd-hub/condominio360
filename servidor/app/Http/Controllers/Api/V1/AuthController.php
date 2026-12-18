<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Condominium;
use App\Models\User;
use App\Support\AuditLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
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

        AuditLogger::record(
            user: $user,
            module: 'Segurança',
            action: 'auth.login',
            description: "Login realizado por {$user->name}.",
            condominiumId: $user->condominium_id,
            request: $request,
            targetType: User::class,
            targetId: $user->id,
        );

        return response()->json([
            'token_type' => 'Bearer',
            'access_token' => $accessToken,
            'notifications_token' => $notificationsToken,
            'user' => $this->serializeUser($user),
        ]);
    }

    public function requestResidentCode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
        ]);

        /** @var User|null $user */
        $user = User::query()->where('email', $validated['email'])->first();

        if ($user) {
            $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);
            $user->update([
                'two_factor_email_code' => $code,
                'two_factor_email_expires_at' => now()->addMinutes(10),
            ]);

            Mail::raw(
                "Seu código de acesso ao Condo360 é: {$code} (válido por 10 minutos).",
                function ($message) use ($user): void {
                    $message->to($user->email)->subject('Condo360 — Código de acesso');
                },
            );

            AuditLogger::record(
                user: $user,
                module: 'Segurança',
                action: 'auth.resident_code_requested',
                description: 'Código de acesso temporário solicitado.',
                condominiumId: $user->condominium_id,
                request: $request,
                targetType: User::class,
                targetId: $user->id,
            );
        }

        return response()->json([
            'message' => 'Se o e-mail estiver cadastrado, enviamos um código de 6 dígitos.',
        ]);
    }

    public function verifyResidentCode(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'string', 'size:6'],
            'device_name' => ['sometimes', 'string', 'max:120'],
        ]);

        /** @var User|null $user */
        $user = User::query()
            ->with(['condominium', 'unit'])
            ->where('email', $validated['email'])
            ->first();

        $valid = $user !== null
            && $user->two_factor_email_code !== null
            && $user->two_factor_email_expires_at !== null
            && Carbon::parse($user->two_factor_email_expires_at)->isFuture()
            && hash_equals($user->two_factor_email_code, $validated['code']);

        if (! $valid) {
            throw ValidationException::withMessages([
                'code' => ['Código inválido ou expirado. Solicite um novo código.'],
            ]);
        }

        $user->update([
            'two_factor_email_code' => null,
            'two_factor_email_expires_at' => null,
        ]);

        $device = $validated['device_name'] ?? 'web';
        $accessToken = $user->createToken($device, ['*'])->plainTextToken;
        $notificationsToken = $user->createToken($device.':notifications', ['notifications:read'])->plainTextToken;

        AuditLogger::record(
            user: $user,
            module: 'Segurança',
            action: 'auth.resident_code_login',
            description: "Login por código temporário realizado por {$user->name}.",
            condominiumId: $user->condominium_id,
            request: $request,
            targetType: User::class,
            targetId: $user->id,
        );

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
        $user = $request->user();
        $user?->currentAccessToken()?->delete();

        if ($user instanceof User) {
            AuditLogger::record(
                user: $user,
                module: 'Segurança',
                action: 'auth.logout',
                description: "Logout realizado por {$user->name}.",
                condominiumId: $user->condominium_id,
                request: $request,
                targetType: User::class,
                targetId: $user->id,
            );
        }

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
