<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

#[Fillable(['condominium_id', 'title', 'category', 'visibility', 'summary', 'published_at'])]
class Document extends Model
{
    use Auditable;

    /** @return array<string, string> */
    protected function casts(): array
    {
        return [
            'published_at' => 'date:Y-m-d',
        ];
    }

    /** @return BelongsTo<Condominium, $this> */
    public function condominium(): BelongsTo
    {
        return $this->belongsTo(Condominium::class);
    }
}
