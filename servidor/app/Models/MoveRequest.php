<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MoveRequest extends Model
{
    use Auditable;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'condominium_id',
        'unit_id',
        'user_id',
        'type',
        'move_date',
        'time_slot',
        'carrier_name',
        'carrier_phone',
        'notes',
        'status',
        'management_notes',
    ];

    /**
     * @return BelongsTo<Condominium, $this>
     */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }

    /**
     * @return BelongsTo<Unit, $this>
     */
    public function unit(): BelongsTo
    {
        return $this->belongsTo(Unit::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
