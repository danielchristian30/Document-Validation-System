<?php

namespace App\Models;

use App\Support\AuditLogger;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Auth;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Models\Activity;
use Spatie\Activitylog\Traits\LogsActivity;

class Category extends Model
{
    use HasFactory, HasUuids, LogsActivity;

    protected $fillable = [
        'bidang',
        'name',
        'is_active',
        'deactivated_at',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
            'deactivated_at' => 'datetime',
        ];
    }

    // Relasi: satu kategori bisa memiliki banyak dokumen
    public function documents(): HasMany
    {
        return $this->hasMany(Document::class, 'category_id');
    }

    /**
     * Konfigurasi pencatatan activity log untuk model Category.
     */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('document-activity')
            ->logOnly([
                'bidang',
                'name',
                'is_active',
                'deactivated_at',
            ])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }

    /**
     * Menyesuaikan nama event, deskripsi, dan metadata request ke setiap aktivitas model.
     */
    public function tapActivity(Activity $activity, string $eventName): void
    {
        $actor = Auth::user();
        $actorName = $actor?->name ?? $actor?->username ?? 'System';
        $targetName = $this->name ?? 'kategori dokumen';

        if ($eventName === 'updated' && $this->wasChanged('is_active')) {
            $activity->event = $this->is_active ? 'activated' : 'deactivated';
        }

        $activity->description = match ($eventName) {
            'created' => "{$actorName} membuat kategori dokumen baru \"{$targetName}\".",
            'updated' => $this->wasChanged('is_active')
                ? (
                    $this->is_active
                        ? "{$actorName} mengaktifkan kembali kategori dokumen \"{$targetName}\"."
                        : "{$actorName} menonaktifkan kategori dokumen \"{$targetName}\"."
                )
                : "{$actorName} memperbarui nama kategori dokumen menjadi \"{$targetName}\".",
            'deleted' => "{$actorName} menghapus kategori dokumen \"{$targetName}\" dari sistem.",
            default   => "{$actorName} melakukan aktivitas {$eventName} pada kategori dokumen \"{$targetName}\".",
        };

        $activity->properties = $activity->properties->merge(
            AuditLogger::requestMetadata()
        );
    }
}