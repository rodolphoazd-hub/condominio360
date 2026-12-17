<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table('condominiums')]
#[Fillable([
    'name',
    'short_name',
    'code',
    'city',
    'state',
    'zip_code',
    'ibge_code',
    'cnpj',
    'building_type',
    'municipal_registration',
    'land_area_m2',
    'address',
    'contact_name',
    'phone',
    'email',
    'billing_due_day',
    'reserve_fund_percent',
    'individual_utilities',
    'convention_text',
    'internal_rules_text',
    'convention_updated_at',
    'units_count',
    'blocks_count',
    'floors_per_block',
    'units_per_floor',
    'matrix_notes',
])]
class Condominium extends Model
{
    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'individual_utilities' => 'array',
            'convention_updated_at' => 'datetime',
        ];
    }

    /** @return HasMany<Unit, $this> */
    public function units(): HasMany
    {
        return $this->hasMany(Unit::class);
    }

    /** @return HasMany<CommonArea, $this> */
    public function commonAreas(): HasMany
    {
        return $this->hasMany(CommonArea::class);
    }
}
