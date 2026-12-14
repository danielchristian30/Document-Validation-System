<?php

namespace App\Models;

use App\Support\AuditLogger;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Auth;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Models\Activity;
use Spatie\Activitylog\Traits\LogsActivity;

class Document extends Model
{
    use HasFactory, HasUuids, LogsActivity;

    protected $fillable = [
        'document_number',
        'category_id',
        'uploader_id',
        'name',
        'original_filename',
        'file_extension',
        'file_size',
        'file_hash',
        'file_signature',
        'unit_count',
        'temp_file_path',
        'status',
        'error_message',
        'signed_at',
        'revoked_at',
        'revoked_by',
        'revoked_reason',
    ];

    protected function casts(): array
    {
        return [
            'file_size'  => 'integer',
            'unit_count' => 'integer',
            'signed_at'  => 'datetime',
            'revoked_at' => 'datetime',
        ];
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'category_id');
    }

    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploader_id');
    }

    public function revoker(): BelongsTo
    {
        return $this->belongsTo(User::class, 'revoked_by');
    }

    public function units(): HasMany
    {
        return $this->hasMany(DocumentUnit::class, 'document_id')->orderBy('unit_index');
    }

    public function verifications(): HasMany
    {
        return $this->hasMany(DocumentVerification::class, 'document_id');
    }

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('document-activity')
            ->logOnly([
                'document_number',
                'category_id',
                'name',
                'status',
                'revoked_at',
                'revoked_by',
                'revoked_reason',
            ])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }

    public function tapActivity(Activity $activity, string $eventName): void
    {
        $actor = Auth::user();
        $actorName = $actor?->name ?? $actor?->username ?? 'System';
        $docLabel = $this->document_number
            ? "{$this->name} ({$this->document_number})"
            : ($this->name ?? 'dokumen');

        if ($eventName === 'updated' && $this->wasChanged('status')) {
            $activity->event = match ($this->status) {
                'signed'  => 'signed',
                'revoked' => 'revoked',
                'failed'  => 'failed',
                default   => 'updated',
            };
        }

        $activity->description = match ($eventName) {
            'created' => "{$actorName} mengunggah dokumen baru \"{$docLabel}\" untuk penandatanganan digital.",
            'updated' => $this->wasChanged('status')
                ? match ($this->status) {
                    'signed'  => "{$actorName} menandatangani dokumen \"{$docLabel}\".",
                    'revoked' => "{$actorName} mencabut validitas tanda tangan dokumen \"{$docLabel}\".",
                    'failed'  => "Pemrosesan tanda tangan digital pada dokumen \"{$docLabel}\" gagal.",
                    default   => "{$actorName} memperbarui status dokumen \"{$docLabel}\".",
                }
                : "{$actorName} memperbarui data dokumen \"{$docLabel}\".",
            'deleted' => "{$actorName} menghapus dokumen \"{$docLabel}\" dari sistem.",
            default   => "{$actorName} melakukan aktivitas {$eventName} pada dokumen \"{$docLabel}\".",
        };

        $activity->properties = $activity->properties->merge(
            AuditLogger::requestMetadata()
        );
    }
}