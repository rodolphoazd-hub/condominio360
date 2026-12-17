<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Supplier extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'condominium_id',
        'name',
        'category',
        'document',
        'contact_name',
        'phone',
        'email',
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
