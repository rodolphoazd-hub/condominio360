<?php

namespace App\Support;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class AuditLogger
{
    /**
     * @param  array<string, mixed>|null  $metadata
     */
    public static function record(
        ?User $user,
        string $module,
        string $action,
        string $description,
        ?int $condominiumId = null,
        ?Request $request = null,
        ?string $targetType = null,
        ?int $targetId = null,
        ?array $metadata = null,
    ): AuditLog {
        return AuditLog::query()->create([
            'condominium_id' => $condominiumId ?? $user?->condominium_id,
            'user_id' => $user?->id,
            'user_name' => $user !== null ? $user->name : 'Sistema',
            'module' => $module,
            'action' => $action,
            'description' => Str::limit($description, 500, ''),
            'ip_address' => $request?->ip(),
            'target_type' => $targetType,
            'target_id' => $targetId,
            'metadata' => $metadata,
        ]);
    }
}
