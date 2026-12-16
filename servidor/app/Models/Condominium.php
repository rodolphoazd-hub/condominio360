<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Attributes\Table;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Table('condominiums')]
#[Fillable([
    'name',
    'code',
    'city',
    'units_count',
    'blocks_count',
    'floors_per_block',
    'units_per_floor',
    'matrix_notes',
])]
class Condominium extends Model
{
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
