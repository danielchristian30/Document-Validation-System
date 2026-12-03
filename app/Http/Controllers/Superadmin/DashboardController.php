<?php

namespace App\Http\Controllers\Superadmin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Spatie\Activitylog\Models\Activity;
use Illuminate\Support\Str;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        abort_unless(
            $this->isAuthorizedSuperadmin($request->user()),
            403,
            'Akses ditolak: Akun tidak terdaftar sebagai superadmin secara sah.'
        );
        
        // Active Users
        $activeUsers = User::where('is_active', true)->count();
        $inactiveUsers = User::where('is_active', false)->count();
        $totalAdmins = User::where('role', 'admin')->count();
        $totalEmployees = User::where('role', 'employee')->count();

        // Blocked IP
        $blockedIPsCount = DB::table('blocked_ips')->count();
        $auditLogsCount = Activity::whereDate('created_at', today())->count();

        // Aktifitas Keamanan
        $recentActivities = Activity::with('causer')
            ->latest()
            ->take(5)
            ->get()
            ->map(function ($activity) {
                $ip = $activity->properties['ip'] ?? request()->ip();

                $failedEvents = [
                    'login_failed',
                    'account_deactivated',
                    'access_denied',
                    'ip_blocked',
                    'blocked',
                ];

                $isFailedByEvent = in_array($activity->event, $failedEvents, true);
                $isFailedByText  = Str::contains(
                    Str::lower($activity->description ?? ''),
                    ['gagal', 'ditolak', 'diblokir']
                );
                
                return [
                    'id' => $activity->id,
                    'description' => $activity->description,
                    'causer_name' => $activity->causer ? $activity->causer->name : 'Sistem / Tamu',
                    'ip_address' => $ip,
                    'created_at' => $activity->created_at?->toIso8601String(),
                    'is_success' => ! ($isFailedByEvent || $isFailedByText),
                ];
            });

        return Inertia::render('Superadmin/Dashboard', [
            'stats' => [
                'activeUsers' => $activeUsers,
                'inactiveUsers' => $inactiveUsers,
                'totalAdmins' => $totalAdmins,
                'totalEmployees' => $totalEmployees,
                'blockedIPs' => $blockedIPsCount,
                'auditLogs' => $auditLogsCount,
            ],
            'recentActivities' => $recentActivities,
        ]);
    }
}
