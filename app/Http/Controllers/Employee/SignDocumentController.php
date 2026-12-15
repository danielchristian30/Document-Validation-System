<?php

namespace App\Http\Controllers\Employee;

use App\Http\Controllers\Controller;
use App\Http\Requests\Employee\StoreBatchSignDocumentRequest;
use App\Jobs\ProcessDocumentSigningJob;
use App\Models\Category;
use App\Models\Document;
use App\Models\User;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class SignDocumentController extends Controller
{
    /**
     * @return array{0: User, 1: string}
     */
    private function resolveEmployeeContext(Request $request): array
    {
        /** @var User|null $employee */
        $employee = $request->user();

        if (!$employee || $employee->role !== 'employee' || !is_string($employee->bidang) || trim($employee->bidang) === '') {
            abort(403, 'Akses ditolak. Akun pegawai tidak memiliki penetapan bidang yang sah.');
        }

        return [$employee, trim($employee->bidang)];
    }

    /**
     * @return array<int, string>
     */
    public static function resolveBidangCandidates(string $bidang): array
    {
        $stripped = mb_strtolower(trim((string) preg_replace('/^bidang\s+/i', '', trim($bidang))));

        return array_values(array_unique([
            $stripped,
            'bidang ' . $stripped,
        ]));
    }

    public function index(Request $request): Response
    {
        [$employee, $bidang] = $this->resolveEmployeeContext($request);
        $bidangCandidates = self::resolveBidangCandidates($bidang);

        $categories = Category::query()
            ->whereIn(DB::raw('LOWER(TRIM(bidang))'), $bidangCandidates)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name'])
            ->map(function ($category): array {
                /** @var Category $category */
                return [
                    'id'   => $category->id,
                    'name' => $category->name,
                ];
            })
            ->values();

        $rawDocuments = Document::query()
            ->with('category:id,name')
            ->withCount([
                'units as media_unit_count' => fn ($q) => $q->where('unit_type', 'media'),
                'units as raw_file_unit_count' => fn ($q) => $q->where('unit_type', 'raw_file'),
            ])
            ->where('uploader_id', $employee->id)
            ->orderByDesc('created_at')
            ->get();

        $hasPendingDocuments = $rawDocuments->contains(function ($doc): bool {
            /** @var Document $doc */
            return in_array($doc->status, ['pending', 'processing'], true);
        });

        /** @var FilesystemAdapter $localDisk */
        $localDisk = Storage::disk('local');

        $documents = $rawDocuments->map(function ($doc) use ($localDisk): array {
            /** @var Document $doc */
            $timestamp = $doc->signed_at ?? $doc->created_at;

            $ext = strtolower((string) ($doc->file_extension ?: 'pdf'));
            $unitNoun = match ($ext) {
                'pdf'   => 'Halaman',
                'docx'  => 'Bagian',
                'xlsx'  => 'Sheet',
                'csv'   => 'Segmen Baris',
                default => 'Unit',
            };

            $mediaCount = (int) ($doc->getAttribute('media_unit_count') ?? 0);
            $rawFileCount = (int) ($doc->getAttribute('raw_file_unit_count') ?? 0);
            $contentUnitCount = max(0, (int) $doc->unit_count - $mediaCount);

            if ((int) $doc->unit_count <= 0) {
                $unitSummary = '-';
            } elseif ($rawFileCount > 0) {
                $unitSummary = 'Berkas Utuh (Non-Teks)';
            } elseif ($mediaCount > 0 && $contentUnitCount > 0) {
                $unitSummary = "{$contentUnitCount} {$unitNoun} · {$mediaCount} Media";
            } elseif ($mediaCount > 0) {
                $unitSummary = "{$mediaCount} Media";
            } else {
                $unitSummary = "{$doc->unit_count} {$unitNoun}";
            }

            $canDownload = $doc->status === 'signed'
                && is_string($doc->temp_file_path)
                && $doc->temp_file_path !== ''
                && $localDisk->exists($doc->temp_file_path);

            return [
                'id'              => $doc->id,
                'document_number' => $doc->document_number,
                'title'           => $doc->name,
                'category'        => $doc->category?->name ?? 'Tanpa Kategori',
                'file_name'       => $doc->original_filename ?? ($doc->name . '.' . $ext),
                'file_extension'  => strtoupper($ext),
                'file_size'       => $this->formatBytes((int) ($doc->file_size ?? 0)),
                'unit_count'      => (int) $doc->unit_count,
                'unit_summary'    => $unitSummary,
                'sha256'          => $doc->file_hash,
                'signed_at'       => $timestamp?->toIso8601String(),
                'status'          => $this->mapStatusLabel((string) $doc->status),
                'raw_status'      => (string) $doc->status,
                'can_download'    => $canDownload,
                'error_message'   => $doc->error_message,
            ];
        })->values();

        return Inertia::render('Employee/SignDocument/Index', [
            'categories'            => $categories,
            'documents'             => $documents,
            'has_pending_documents' => $hasPendingDocuments,
        ]);
    }

    public function store(StoreBatchSignDocumentRequest $request): RedirectResponse
    {
        [$employee] = $this->resolveEmployeeContext($request);
        $validated = $request->validated();

        $categoryId = (string) $validated['category_id'];
        $items = $validated['documents'];
        $dispatchedCount = 0;

        /** @var FilesystemAdapter $localDisk */
        $localDisk = Storage::disk('local');

        foreach ($items as $item) {
            /** @var UploadedFile $uploadedFile */
            $uploadedFile = $item['file'];
            $extension = strtolower($uploadedFile->getClientOriginalExtension() ?: 'pdf');

            $document = new Document([
                'category_id'       => $categoryId,
                'uploader_id'       => $employee->id,
                'name'              => trim((string) $item['title']),
                'original_filename' => $uploadedFile->getClientOriginalName(),
                'file_extension'    => $extension,
                'file_size'         => $uploadedFile->getSize(),
                'status'            => 'pending',
            ]);

            $document->id = (string) Str::uuid();
            $uuidFilename = "{$document->id}.{$extension}";
            $document->temp_file_path = $localDisk->putFileAs(
                'temp-signing',
                $uploadedFile,
                $uuidFilename
            );
            $document->save();

            ProcessDocumentSigningJob::dispatch(
                $document->id,
                $request->ip(),
                $request->userAgent()
            );
            $dispatchedCount++;
        }

        $message = $dispatchedCount === 1
            ? '1 dokumen berhasil masuk antrean penandatanganan digital.'
            : "{$dispatchedCount} dokumen berhasil masuk antrean penandatanganan digital.";

        return redirect()
            ->route('employee.sign-document.index')
            ->with('success', $message);
    }

    /**
     * Unduh berkas bertanda tangan secara idempoten (read-only tanpa mengubah state atau menghapus file).
     */
    public function download(Request $request, Document $document): BinaryFileResponse|RedirectResponse
    {
        [$employee] = $this->resolveEmployeeContext($request);

        if ($document->uploader_id !== $employee->id) {
            abort(403, 'Anda tidak memiliki izin untuk mengunduh dokumen ini.');
        }

        if ($document->status !== 'signed') {
            return redirect()
                ->route('employee.sign-document.index')
                ->with('error', 'Hanya dokumen berstatus Valid yang dapat diunduh.');
        }

        /** @var FilesystemAdapter $localDisk */
        $localDisk = Storage::disk('local');
        $tempPath = (string) $document->temp_file_path;

        if ($tempPath === '' || !$localDisk->exists($tempPath)) {
            return redirect()
                ->route('employee.sign-document.index')
                ->with('error', 'Berkas unduhan sudah dihapus otomatis karena melewati batas waktu simpan 3 Hari.');
        }

        $absolutePath = $localDisk->path($tempPath);
        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            return redirect()
                ->route('employee.sign-document.index')
                ->with('error', 'Berkas sementara tidak dapat dibaca oleh server.');
        }

        $ext = strtolower((string) ($document->file_extension ?: 'pdf'));
        $baseName = pathinfo((string) ($document->original_filename ?: $document->name), PATHINFO_FILENAME);
        $safeBase = preg_replace('/[^A-Za-z0-9._-]+/', '-', $baseName) ?: 'dokumen';
        $prefix = $document->document_number ? "{$document->document_number}_" : 'SIGNED_';
        $downloadFilename = "{$prefix}{$safeBase}.{$ext}";

        $mimeType = match ($ext) {
            'pdf'   => 'application/pdf',
            'docx'  => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'xlsx'  => 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            'csv'   => 'text/csv; charset=UTF-8',
            default => 'application/octet-stream',
        };

        while (ob_get_level() > 0) {
            ob_end_clean();
        }
        return response()->download($absolutePath, $downloadFilename, [
            'Content-Type'      => $mimeType,
            'X-Document-Number' => (string) ($document->document_number ?? ''),
            'X-Content-SHA256'  => (string) ($document->file_hash ?? ''),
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

    private function formatBytes(int $bytes): string
    {
        if ($bytes <= 0) {
            return '-';
        }
        $units = ['B', 'KB', 'MB', 'GB'];
        $exp = min((int) floor(log($bytes, 2048)), count($units) - 1);
        $val = $bytes / (2048 ** $exp);
        return number_format($val, $exp === 0 ? 0 : 2, ',', '.') . ' ' . $units[$exp];
    }
}