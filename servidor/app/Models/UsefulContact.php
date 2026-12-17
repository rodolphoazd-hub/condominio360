<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UsefulContact extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'condominium_id',
        'name',
        'category',
        'phone',
        'whatsapp',
        'hours',
        'notes',
        'is_emergency',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_emergency' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Condominium, $this>
     */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }
}
