<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable([
    'condominium_id',
    'author_id',
    'title',
    'body',
    'category',
    'audience',
    'target_type',
    'target_blocks',
    'target_roles',
    'channels',
    'pinned',
    'require_read_confirmation',
    'scheduled_at',
])]
class Announcement extends Model
{
    use Auditable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'pinned' => 'boolean',
            'require_read_confirmation' => 'boolean',
            'target_blocks' => 'array',
            'target_roles' => 'array',
            'channels' => 'array',
            'scheduled_at' => 'datetime',
        ];
    }

    /** @return BelongsTo<Condominium, $this> */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }

    /** @return BelongsTo<User, $this> */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }
}
