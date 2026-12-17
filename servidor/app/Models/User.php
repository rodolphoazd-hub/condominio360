<?php

namespace App\Models;

use Database\Factories\UserFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Hidden;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

#[Fillable([
    'condominium_id',
    'unit_id',
    'avatar_path',
    'name',
    'email',
    'password',
    'two_factor_method',
    'two_factor_secret',
    'two_factor_confirmed_at',
    'two_factor_email_code',
    'two_factor_email_expires_at',
])]
#[Hidden(['password', 'remember_token', 'two_factor_secret', 'two_factor_email_code'])]
class User extends Authenticatable
{
    /** @use HasFactory<UserFactory> */
    use HasApiTokens, HasFactory, HasRoles, Notifiable;

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'two_factor_confirmed_at' => 'datetime',
            'two_factor_email_expires_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Condominium, $this> */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }

    /** @return BelongsTo<Unit, $this> */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    public function isAdministrador(): bool
    {
        return $this->hasRole('administrador');
    }

    public function isAdministradoraCondominio(): bool
    {
        return $this->hasRole('administradora_condominio');
    }

    public function canSwitchCondominium(): bool
    {
        return $this->isAdministrador()
            || ($this->isAdministradoraCondominio() && $this->condominium_id === null);
    }

    public function canManageMatrix(): bool
    {
        return $this->hasAnyRole(['administrador', 'administradora_condominio']);
    }

    public function isManagement(): bool
    {
        return $this->hasAnyRole(['administrador', 'administradora_condominio', 'sindico']);
    }

    /**
     * Resolve effective condominium scope for queries (null means consolidated for multi-condo roles).
     */
    public function scopedCondominiumId(?int $requestedCondominiumId): ?int
    {
        if ($this->canSwitchCondominium()) {
            return $requestedCondominiumId;
        }

        return $this->condominium_id;
    }
}
