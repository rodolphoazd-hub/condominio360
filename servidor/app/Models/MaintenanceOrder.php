<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'condominium_id',
    'type',
    'title',
    'description',
    'assignee_name',
    'due_date',
    'status',
    'is_public',
])]
class MaintenanceOrder extends Model
{
    use Auditable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'due_date' => 'date:Y-m-d',
            'is_public' => 'boolean',
        ];
    }

    /** @return BelongsTo<Condominium, $this> */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }
}
