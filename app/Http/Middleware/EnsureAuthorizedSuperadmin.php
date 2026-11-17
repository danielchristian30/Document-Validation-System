<?php

namespace App\Http\Middleware;

use App\Support\AuditLogger;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

class EnsureAuthorizedSuperadmin
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && $user->role === 'superadmin') {

            // Periksa whitelist menggunakan method terpusat pada User.
            if (! $user->isAuthorizedSuperadmin()) {

                AuditLogger::log(
                    logName: 'security',
                    description: "Percobaan akses oleh '{$user->name}' ditolak. Superadmin tidak terdaftar dalam whitelist.",
                    event: 'unauthorized_superadmin',
                    customProperties: [
                        'user_id' => $user->id,
                        'username' => $user->username,
                        'email' => $user->email,
                        'role' => $user->role,
                    ]
                );

                Auth::guard('web')->logout();

                $request->session()->invalidate();
                $request->session()->regenerateToken();

                abort_unless(
                    $user->isAuthorizedSuperadmin(),
                    403,
                    'Akses ditolak: Akun tidak terdaftar sebagai superadmin secara sah.'
                );
            }
        }

        return $next($request);
    }
}
