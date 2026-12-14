<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Models\Document;
use App\Models\User;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Activitylog\Models\Activity;

class DashboardController extends Controller
{
    /**
     * Validasi akun pegawai dan penetapan bidang.
     *
     * @return array{0: User, 1: string}
     */
    private function resolveEmployeeContext(Request $request): array
    {
        /** @var User|null $employee */
        $employee = $request->user();

        if (
            !$employee
            || $employee->role !== 'employee'
            || !is_string($employee->bidang)
            || trim($employee->bidang) === ''
        ) {
            abort(403, 'Akses ditolak. Akun pegawai tidak memiliki penetapan bidang yang sah.');
        }

        return [$employee, trim($employee->bidang)];
    }

    public function index(Request $request): Response
    {
        [$employee, $bidang] = $this->resolveEmployeeContext($request);

        // 1. Ringkasan statistik dokumen milik pegawai
        $statusCounts = Document::query()
            ->where('uploader_id', $employee->id)
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $validCount = (int) ($statusCounts['signed'] ?? 0);
        $failedCount = (int) ($statusCounts['failed'] ?? 0);
        $revokedCount = (int) ($statusCounts['revoked'] ?? 0);
        $pendingCount = (int) ($statusCounts['pending'] ?? 0) + (int) ($statusCounts['processing'] ?? 0);
        $totalCount = $validCount + $failedCount + $revokedCount + $pendingCount;

        $stats = [
            'total'   => $totalCount,
            'valid'   => $validCount,
            'failed'  => $failedCount,
            'revoked' => $revokedCount,
            'pending' => $pendingCount,
        ];

        // 2. 5 Dokumen terbaru milik pegawai
        $recentDocuments = Document::query()
            ->with('category:id,name')
            ->where('uploader_id', $employee->id)
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(function ($doc): array {
                /** @var Document $doc */
                $timestamp = $doc->signed_at ?? $doc->created_at;
                $formattedDate = $timestamp
                    ? $timestamp->copy()->timezone('Asia/Makassar')->translatedFormat('d M Y · H.i') . ' WITA'
                    : '-';

                return [
                    'id'              => $doc->id,
                    'document_number' => $doc->document_number,
                    'name'            => $doc->name,
                    'file_extension'  => strtoupper((string) ($doc->file_extension ?? '')),
                    'category'        => $doc->category?->name ?? 'Tanpa Kategori',
                    'date'            => $formattedDate,
                    'status'          => $this->mapStatusLabel((string) $doc->status),
                ];
            })
            ->values();

        // 3. 5 Aktivitas terbaru pada dokumen milik pegawai
        $employeeDocumentIds = Document::query()
            ->where('uploader_id', $employee->id)
            ->select('id');

        $activities = Activity::query()
            ->with(['subject' => function ($morphTo): void {
                if ($morphTo instanceof MorphTo) {
                    $morphTo->morphWith([
                        Document::class => ['category:id,name'],
                    ]);
                }
            }])
            ->where('log_name', 'document-activity')
            ->where('subject_type', Document::class)
            ->whereIn('subject_id', $employeeDocumentIds)
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(function ($activity): array {
                /** @var Activity $activity */
                /** @var Document|null $doc */
                $doc = $activity->subject instanceof Document ? $activity->subject : null;
                $event = strtolower((string) ($activity->event ?? 'updated'));

                [$title, $icon, $tone] = match ($event) {
                    'signed'  => ['Dokumen berhasil ditandatangani', 'check', 'green'],
                    'created' => ['Dokumen baru diunggah', 'document', 'maroon'],
                    'failed'  => ['Pemrosesan tanda tangan gagal', 'shield', 'red'],
                    'revoked' => ['Tanda tangan dokumen dicabut', 'shield', 'red'],
                    default   => ['Status dokumen diperbarui', 'document', 'maroon'],
                };

                $docName = $doc?->name ?? 'Dokumen';
                $metaParts = array_filter([
                    $doc?->document_number,
                    $doc?->category?->name,
                ]);

                $timeLabel = $activity->created_at
                    ? $activity->created_at->copy()->timezone('Asia/Makassar')->translatedFormat('d M · H.i') . ' WITA'
                    : '-';

                return [
                    'id'          => $activity->id,
                    'title'       => $title,
                    'description' => $docName,
                    'meta'        => count($metaParts) > 0 ? implode(' · ', $metaParts) : 'Aktivitas Sistem',
                    'time'        => $timeLabel,
                    'icon'        => $icon,
                    'tone'        => $tone,
                ];
            })
            ->values();

        return Inertia::render('Employee/Dashboard', [
            'user' => [
                'id'       => $employee->id,
                'name'     => $employee->name,
                'username' => $employee->username,
                'bidang'   => $bidang,
            ],
            'stats'                 => $stats,
            'recentDocuments'       => $recentDocuments,
            'recentActivities'      => $activities,
            'has_pending_documents' => $pendingCount > 0,
        ]);
    }

    private function mapStatusLabel(string $status): string
    {
        return match (strtolower($status)) {
            'signed'     => 'Valid',
            'revoked'    => 'Dicabut',
            'processing' => 'Diproses',
            'pending'    => 'Menunggu',
            'failed'     => 'Gagal',
            default      => 'Menunggu',
        };
    }
}