<?php

namespace App\Http\Controllers\Superadmin;

use App\Http\Controllers\Controller;
use App\Models\BlockedIp;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Illuminate\Http\RedirectResponse;
use App\Support\AuditLogger;
use PhpParser\Node\Stmt\Block;

class IpBlockListController extends Controller
{
    /**
     * Menampilkan daftar IP yang diblokir.
     */

    public function index(): InertiaResponse 
    {
        $blockedIps = BlockedIp::query()
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Superadmin/IpBlocklist/Index', [
            'blockedIps' => $blockedIps,
            'reasonOptions' => config('access.ip_block_reasons', []),
        ]); 
    }

     /**
     * Memblokir IP secara manual oleh Superadmin.
     */
     public function store(Request $request): RedirectResponse
     {
        $validated = $request->validate([
            'ip_address' => [
                'required',
                'string',
                'ip',
                Rule::unique('blocked_ips', 'ip_address'),
            ],
            'reason' => ['nullable', 'string', 'max:255'],
        ], [
            'ip_address.required' => 'Alamat IP wajib diisi.',
            'ip_address.ip' => 'Format alamat IP tidak valid.',
            'ip_address.unique' => 'Alamat IP sudah terdaftar.',
        ]);

        $ipAddress = trim($validated['ip_address']);

        $blockedIP = BlockedIp::create([
            'ip_address' => $ipAddress,
            'reason' => $validated['reason'] ?? null,
            'source' => 'manual',
        ]);

        Cache::forget('system_blocked_ips');

        // Catat ke System Logs
        AuditLogger::log(
            logName: 'security',
            description: "Superadmin menambahkan alamat IP {$ipAddress} ke daftar blokir manual.",
            event: 'ip_blocked',
            customProperties: [
                'blocked_ip' => $ipAddress,
                'reason' => $validated['reason'] ?? null,
            ]
        );

        return back()->with(
            'success',
            "Alamat IP {$blockedIP['ip_address']} berhasil diblokir"
        );
     }

     /**
     * Membuka blokir IP.
     */
    public function destroy(BlockedIp $blockedIp): RedirectResponse
    {
        $ipAddress = $blockedIp->ip_address;
        $blockedIp->delete();

        Cache::forget('system_blocked_ips');

        // Catat ke System Logs
        AuditLogger::log(
            logName: 'security',
            description: "Superadmin membuka blokir untuk alamat IP {$ipAddress}.",
            event: 'ip_unblocked',
            customProperties: [
                'unblocked_ip' => $ipAddress,
            ]
        );

        return back()->with(
            'success',
            "Blokir IP {$ipAddress} berhasil dicabut."
        );
    }
}