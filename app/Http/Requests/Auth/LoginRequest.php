<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use App\Support\AuditLogger;
use App\Models\User;

class LoginRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'login' => ['required', 'string'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Attempt to authenticate the request's credentials.
     *
     * @throws ValidationException
     */
    
public function authenticate(): void
{
    $this->ensureIsNotRateLimited();

    // Normalisasi input login.
    $loginInput = Str::lower($this->input('login'));

    // Tentukan apakah input berupa email atau username.
    $loginField = filter_var($loginInput, FILTER_VALIDATE_EMAIL)
        ? 'email'
        : 'username';

    $this->merge([
        'login' => $loginInput,
        $loginField => $loginInput,
    ]);

    // Verifikasi username/email dan password.
    if (! Auth::attempt(
        $this->only($loginField, 'password'),
        $this->boolean('remember')
    )) {
        RateLimiter::hit($this->throttleKey());

        AuditLogger::log(
            logName: 'authentication',
            description: "Percobaan login gagal oleh {$loginInput}.",
            event: 'login_failed',
            customProperties: [
                'attempted_login' => $loginInput,
                'login_field' => $loginField,
            ]
        );

        throw ValidationException::withMessages([
            'login' => __('auth.failed'),
        ]); 
    }

    // Ambil user setelah autentikasi berhasil.
    /** @var User|null $user */
    $user = Auth::user();

    // Pemeriksaan status akun.
    if ($user && ! $user->is_active) {
        AuditLogger::log(
            logName: 'security',
            description: "Percobaan login ditolak. Akun '{$user->username}' sedang nonaktif.",
            event: 'account_deactivated',
            customProperties: [
                'user_id' => $user->id,
                'username' => $user->username,
                'role' => $user->role,
            ]
        );

        Auth::guard('web')->logout();

        throw ValidationException::withMessages([
            'login' => 'Akun Anda telah dinonaktifkan. Silakan menghubungi Superadmin atau Admin Bidang anda.',
        ]);
    }

    // Pemeriksaan whitelist superadmin SEBELUM login berhasil dicatat.
    if ($user && $user->role === 'superadmin' && ! $user->isAuthorizedSuperadmin()) {
        AuditLogger::log(
            logName: 'security',
            description: "Percobaan login ditolak. Akun Superadmin '{$user->name}' tidak terdaftar dalam whitelist.",
            event: 'access_denied',
            customProperties: [
                'user_id' => $user->id,
                'username' => $user->username,
                'role' => $user->role,
            ]
        );

        Auth::guard('web')->logout();

        throw ValidationException::withMessages([
            'login' => 'Akses ditolak: Akun tidak terdaftar sebagai superadmin secara sah.',
        ]);
    }

    // Hanya akun yang lolos seluruh pemeriksaan yang dicatat berhasil login.
    AuditLogger::log(
        logName: 'authentication',
        description: "Pengguna {$user->name} dengan role ({$user->role}) berhasil masuk ke sistem.",
        event: 'login',
        customProperties: [
            'user_id' => $user->id,
            'role' => $user->role,
        ]
    );

    RateLimiter::clear($this->throttleKey());
}


    /**
     * Ensure the login request is not rate limited.
     *
     * @throws ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        if (! RateLimiter::tooManyAttempts($this->throttleKey(), 15)) {
            return;
        }

        event(new Lockout($this));

        $seconds = RateLimiter::availableIn($this->throttleKey());

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $seconds,
                'minutes' => ceil($seconds / 60),
            ]),
        ]);
    }

    /**
     * Get the rate limiting throttle key for the request.
     */
    public function throttleKey(): string
    {
        return Str::transliterate(Str::lower($this->string('login')).'|'.$this->ip());
    }
}