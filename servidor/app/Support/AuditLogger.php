<?php

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;

class AuditLogger
{
    public static function record(
        ?User $user,
        string $module,
        string $action,
        string $description,
        ?int $condominiumId = null,
        ?Request $request = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'condominium_id' => $condominiumId ?? $user?->condominium_id,
            'user_id' => $user?->id,
            'user_name' => $user !== null ? $user->name : 'Sistema',
            'module' => $module,
            'action' => $action,
            'description' => $description,
            'ip_address' => $request?->ip(),
        ]);
    }
}
