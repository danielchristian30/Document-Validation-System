<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Activitylog\Models\Activity;

class DashboardController extends Controller
{
    public function index(Request $request)
    {
        $admin = $request->user();

        // autorisasi admin
        abort_unless(
            $admin && $admin->role === 'admin',
            403,
            'Akses ditolak.'
        );

        // Pengecekan bidang admin
        abort_if(
            blank($admin->bidang),
            403,
            'Admin tidak memiliki bidang yang ditetapkan.'
        );

        $bidang = $admin->bidang;


         /*
         *
         * Hanya dokumen yang diunggah oleh employee
         * pada bidang admin yang sedang login.
         *
         * Query ini digunakan kembali agar seluruh statistik,
         * daftar dokumen, dan aktivitas memiliki ruang lingkup sama.
         */

        $documentsQuery = Document::query()
            ->whereHas('uploader', function ($query) use ($bidang) {
                $query
                    ->where('role', 'employee')
                    ->where('bidang',$bidang);
            });

        /*
         * Statistik dokumen.
         *
         * Total       = seluruh dokumen.
         * Valid       = dokumen berstatus signed.
         * Revoked     = dokumen berstatus revoked.
         *
         * Menggunakan satu query agregasi PostgreSQL.
         */

        $statsRaw = (clone $documentsQuery)
            ->selectRaw("
                COUNT(*) FILTER (WHERE status IN ('signed', 'revoked')) as total,
                COUNT(*) FILTER (WHERE status = 'signed') as valid_count,
                COUNT(*) FILTER (WHERE status = 'revoked') as revoked_count
            ")
            ->first();

        $stats = [
            'total' => (int) ($statsRaw->total ?? 0),
            'valid' => (int) ($statsRaw->valid_count ?? 0),
            'revoked' => (int) ($statsRaw->revoked_count ?? 0),
        ];

        /*
         * Menampilkan Lima dokumen terbaru.
         *
         * Semua status ditampilkan agar admin dapat memantau
         * dokumen yang masih pending atau sedang diproses.
         */

        $recentDocuments = (clone $documentsQuery)
            ->with('uploader:id,name')
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($document) {
                /** @var Document $document */
                return [
                    'id' => $document->id,
                    'name' => $document->name,
                    'signer' => $document->uploader?->name ?? 'Pegawai',
                    'created_at' => $document->created_at?->toIso8601String(),
                    'status' => $document->status,
                ];
            })
            ->values();
        

        /*
         * Menampilkan Lima aktivitas terbaru pada dokumen bidang admin.
         *
         * Aktivitas hanya diambil jika dokumen terkait
         * diunggah oleh employee pada bidang admin tersebut.
         */
        $recentActivities = Activity::query()
            ->with([
                'causer:id,name,role',
                'subject',
            ])
            ->where('subject_type', (new Document())->getMorphClass())
            ->whereHasMorph(
                'subject',
                [Document::class],
                function ($query) use ($bidang) {
                    $query->whereHas('uploader', function ($uploaderQuery) use ($bidang) {
                        $uploaderQuery
                            ->where('role', 'employee')
                            ->where('bidang', $bidang);
                    });
                }
            )
            ->latest()
            ->limit(5)
            ->get()
            ->map(function ($activity) {
                /** @var Activity $activity */
                /** @var Document|null $document */
                $document = $activity->subject;

                $newStatus = $activity->properties['attributes']['status']
                    ?? $document?->status;

                if ($activity->event === 'created') {
                    $title = 'Dokumen baru diunggah';
                    $icon = 'document';
                    $tone = 'maroon';
                } elseif (
                    $activity->event === 'updated'
                    && $newStatus === 'revoked'
                ) {
                    $title = 'Dokumen dicabut';
                    $icon = 'shield';
                    $tone = 'red';
                } elseif (
                    $activity->event === 'updated'
                    && $newStatus === 'signed'
                ) {
                    $title = 'Dokumen ditandatangani';
                    $icon = 'check';
                    $tone = 'green';
                } elseif (
                    $activity->event === 'updated'
                    && $newStatus === 'failed'
                ) {
                    $title = 'Penandatanganan gagal';
                    $icon = 'alert';
                    $tone = 'red';
                } else {
                    $title = 'Pembaruan dokumen';
                    $icon = 'document';
                    $tone = 'maroon';
                }

                return [
                    'id' => $activity->id,
                    'title' => $title,
                    'description' => $document?->name
                        ?? $activity->description,
                    'actor' => $activity->causer?->name
                        ?? 'Sistem (Worker)',
                    'created_at' => $activity->created_at?->toIso8601String(),
                    'icon' => $icon,
                    'tone' => $tone,
                ];
            })
            ->values();

        return Inertia::render('Admin/Dashboard', [
            'bidang' => $bidang,
            'stats' => $stats,
            'recentDocuments' => $recentDocuments,
            'recentActivities' => $recentActivities,
        ]);
    }
}
