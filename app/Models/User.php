<?php

namespace App\Models;

use App\Support\AuditLogger;
use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Support\Facades\Auth;
use Spatie\Activitylog\LogOptions;
use Spatie\Activitylog\Models\Activity;
use Spatie\Activitylog\Traits\LogsActivity;

class User extends Authenticatable
{
    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, Notifiable, HasUuids, LogsActivity;

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'username',
        'email',
        'password',
        'role',
        'bidang',
        'is_active',
        'deactivated_at',
    ];

    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
            'is_active' => 'boolean',
            'deactivated_at' => 'datetime',
        ];
    }

    /**
     * Konfigurasi pencatatan activity log untuk model User.
     */
    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->useLogName('user-management')
            ->logOnly([
                'name',
                'username',
                'email',
                'role',
                'bidang',
                'is_active',
                'deactivated_at',
            ])
            ->logOnlyDirty()
            ->dontSubmitEmptyLogs();
    }

    /**
     * Memeriksa apakah akun superadmin terdaftar
     * dalam whitelist konfigurasi aplikasi.
     */
    public function isAuthorizedSuperadmin(): bool
    {
        if ($this->role !== 'superadmin') {
            return false;
        }

        $whitelist = config('access.superadmin_emails', []);

        if (! is_array($whitelist)) {
            return false;
        }

        $authorizedEmails = array_map(
            fn ($email) => strtolower(trim((string) $email)),
            $whitelist
        );

        return in_array(
            strtolower(trim((string) $this->email)),
            $authorizedEmails,
            true
        );
    }

    /**
     * Menyesuaikan nama event, deskripsi, dan metadata HTTP Request ke dalam Activity Log.
     */
    public function tapActivity(Activity $activity, string $eventName): void
    {
        $actor = Auth::user();
        $actorName = $actor?->name ?? $actor?->username ?? 'System';
        $targetName = $this->name ?? $this->username ?? 'pengguna';

        if ($eventName === 'updated' && $this->wasChanged('is_active')) {
            $activity->event = $this->is_active ? 'activated' : 'deactivated';
        }

        $activity->description = match ($eventName) {
            'created' => "{$actorName} membuat akun pengguna baru untuk {$targetName}.",
            'updated' => $this->wasChanged('is_active')
                ? (
                    $this->is_active
                        ? "{$actorName} mengaktifkan kembali akun pengguna {$targetName}."
                        : "{$actorName} menonaktifkan akun pengguna {$targetName}."
                )
                : "{$actorName} memperbarui informasi pengguna {$targetName}.",
            'deleted' => "{$actorName} menghapus akun pengguna {$targetName}.",
            default   => "{$actorName} melakukan aktivitas {$eventName} pada pengguna {$targetName}.",
        };

        $activity->properties = $activity->properties->merge(
            AuditLogger::requestMetadata()
        );
    }

    public function documents(): HasMany
    {
        return $this->hasMany(Document::class, 'uploader_id');
    }
}