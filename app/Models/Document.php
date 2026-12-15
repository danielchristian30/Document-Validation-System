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

    /**
     * Konteks request asal (IP & User-Agent) saat diproses di background queue worker.
     *
     * @var array{ip: ?string, user_agent: ?string}|null
     */
    private static ?array $originRequestContext = null;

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

    public static function setOriginRequestContext(?string $ip, ?string $userAgent): void
    {
        self::$originRequestContext = ($ip !== null || $userAgent !== null)
            ? ['ip' => $ip, 'user_agent' => $userAgent]
            : null;
    }

    public static function clearOriginRequestContext(): void
    {
        self::$originRequestContext = null;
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

        // Saat berjalan di queue worker (Auth::user() null), kaitkan causer ke pegawai pengunggah
        if ($actor === null && in_array($this->status, ['signed', 'failed'], true)) {
            $actor = $this->uploader;
            if ($actor !== null && $activity->causer === null) {
                $activity->causer()->associate($actor);
            }
        }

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

        $metadata = AuditLogger::requestMetadata();

        if (self::$originRequestContext !== null) {
            foreach (['ip', 'ip_address'] as $ipKey) {
                if (array_key_exists($ipKey, $metadata) && self::$originRequestContext['ip'] !== null) {
                    $metadata[$ipKey] = self::$originRequestContext['ip'];
                }
            }
            if (array_key_exists('user_agent', $metadata) && self::$originRequestContext['user_agent'] !== null) {
                $metadata['user_agent'] = self::$originRequestContext['user_agent'];
            }
        }

        $activity->properties = $activity->properties->merge($metadata);
    }
}