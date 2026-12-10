<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class DocumentUnit extends Model
{
    protected $fillable = [
        'document_id',
        'unit_index',
        'unit_type',
        'unit_label',
        'unit_hash',
        'unit_content',
    ];

    protected function casts(): array
    {
        return [
            'unit_index' => 'integer',
        ];
    }

    public function document(): BelongsTo
    {
        return $this->belongsTo(Document::class, 'document_id');
    }
}