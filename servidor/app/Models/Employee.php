<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Employee extends Model
{
    use Auditable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'condominium_id',
        'name',
        'role_title',
        'shift',
        'phone',
        'email',
        'document',
        'hired_at',
        'status',
        'notes',
    ];

    /**
     * @return BelongsTo<Condominium, $this>
     */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }
}
