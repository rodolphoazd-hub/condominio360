<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Support\AuditLogger;
use App\Support\Totp;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Storage;

class ProfileSecurityController extends Controller
{
    public function uploadPhoto(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $request->validate(
            [
                'photo' => ['required', 'file', 'mimes:jpg,jpeg,png,webp', 'max:10240'],
            ],
            [
                'photo.max' => 'A imagem excede o limite de 10 MB.',
                'photo.mimes' => 'Formato inválido. Use JPG, PNG ou WEBP.',
            ],
        );

        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
        }

        $path = $request->file('photo')->store('avatars', 'public');
        $user->update(['avatar_path' => $path]);
        $this->audit($user, 'profile.photo_updated', 'Foto de perfil atualizada.', $request);

        return response()->json([
            'avatar_url' => url('storage/'.$path),
            'message' => 'Foto de perfil atualizada com sucesso.',
        ]);
    }

    public function deletePhoto(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        if ($user->avatar_path) {
            Storage::disk('public')->delete($user->avatar_path);
            $user->update(['avatar_path' => null]);
            $this->audit($user, 'profile.photo_deleted', 'Foto de perfil removida.', $request);
        }

        return response()->json([
            'avatar_url' => null,
            'message' => 'Foto de perfil removida.',
        ]);
    }

    public function setupAppTwoFactor(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $secret = Totp::generateSecret();

        $user->update([
            'two_factor_secret' => $secret,
            'two_factor_confirmed_at' => null,
        ]);
        $this->audit($user, 'security.two_factor_app_setup', 'Configuração de autenticação em duas etapas por aplicativo iniciada.', $request);

        $issuer = rawurlencode('Condo360');
        $account = rawurlencode($user->email);
        $otpauthUrl = "otpauth://totp/{$issuer}:{$account}?secret={$secret}&issuer={$issuer}";

        return response()->json([
            'secret' => $secret,
            'otpauth_url' => $otpauthUrl,
        ]);
    }

    public function confirmAppTwoFactor(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        if (! $user->two_factor_secret || ! Totp::verify($user->two_factor_secret, $validated['code'])) {
            return response()->json([
                'message' => 'Código inválido. Verifique o aplicativo autenticador e tente novamente.',
            ], 422);
        }

        $user->update([
            'two_factor_method' => 'app',
            'two_factor_confirmed_at' => now(),
            'two_factor_email_code' => null,
            'two_factor_email_expires_at' => null,
        ]);
        $this->audit($user, 'security.two_factor_app_enabled', 'Autenticação em duas etapas por aplicativo ativada.', $request);

        return response()->json([
            'two_factor' => ['enabled' => true, 'method' => 'app'],
            'message' => 'Autenticação em duas etapas via aplicativo ativada.',
        ]);
    }

    public function setupEmailTwoFactor(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        $user->update([
            'two_factor_email_code' => $code,
            'two_factor_email_expires_at' => now()->addMinutes(10),
        ]);
        $this->audit($user, 'security.two_factor_email_setup', 'Código de verificação de autenticação em duas etapas por e-mail enviado.', $request);

        Mail::raw(
            "Seu código de verificação em duas etapas do Condo360 é: {$code} (válido por 10 minutos).",
            function ($message) use ($user): void {
                $message->to($user->email)->subject('Condo360 — Código de verificação em duas etapas');
            },
        );

        return response()->json([
            'message' => "Enviamos um código de 6 dígitos para {$user->email}.",
        ]);
    }

    public function confirmEmailTwoFactor(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $validated = $request->validate([
            'code' => ['required', 'string', 'size:6'],
        ]);

        $validCode = $user->two_factor_email_code !== null
            && $user->two_factor_email_expires_at !== null
            && Carbon::parse($user->two_factor_email_expires_at)->isFuture()
            && hash_equals($user->two_factor_email_code, $validated['code']);

        if (! $validCode) {
            return response()->json([
                'message' => 'Código inválido ou expirado. Solicite um novo código por e-mail.',
            ], 422);
        }

        $user->update([
            'two_factor_method' => 'email',
            'two_factor_confirmed_at' => now(),
            'two_factor_email_code' => null,
            'two_factor_email_expires_at' => null,
        ]);
        $this->audit($user, 'security.two_factor_email_enabled', 'Autenticação em duas etapas por e-mail ativada.', $request);

        return response()->json([
            'two_factor' => ['enabled' => true, 'method' => 'email'],
            'message' => 'Autenticação em duas etapas por e-mail ativada.',
        ]);
    }

    public function disableTwoFactor(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();

        $user->update([
            'two_factor_method' => null,
            'two_factor_secret' => null,
            'two_factor_confirmed_at' => null,
            'two_factor_email_code' => null,
            'two_factor_email_expires_at' => null,
        ]);
        $this->audit($user, 'security.two_factor_disabled', 'Autenticação em duas etapas desativada.', $request);

        return response()->json([
            'two_factor' => ['enabled' => false, 'method' => null],
            'message' => 'Autenticação em duas etapas desativada.',
        ]);
    }

    private function audit(User $user, string $action, string $description, Request $request): void
    {
        AuditLogger::record(
            user: $user,
            module: 'Segurança',
            action: $action,
            description: $description,
            condominiumId: $user->condominium_id,
            request: $request,
            targetType: User::class,
            targetId: $user->id,
        );
    }
}
