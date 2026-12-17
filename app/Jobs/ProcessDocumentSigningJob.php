<?php

namespace App\Jobs;

use App\Models\Document;
use App\Models\DocumentUnit;
use App\Services\DocumentExtractionService;
use App\Services\DocumentMetadataService;
use App\Services\DocumentNumberService;
use App\Services\SigningKeyService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class ProcessDocumentSigningJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public int $tries = 3;
    public int $timeout = 120;

    /**
     * @return array<int, int>
     */
    public function backoff(): array
    {
        return [10, 30, 60];
    }

    public function __construct(
        public readonly string $documentId,
        public readonly ?string $originIp = null,
        public readonly ?string $originUserAgent = null
    ) {}

    public function handle(
        DocumentExtractionService $extractionService,
        SigningKeyService $signingKeyService,
        DocumentNumberService $documentNumberService,
        DocumentMetadataService $metadataService
    ): void {
        Document::setOriginRequestContext($this->originIp, $this->originUserAgent);

        try {
            /** @var Document|null $document */
            $document = Document::query()
                ->with(['category:id,bidang,name', 'uploader:id,name,username,bidang'])
                ->find($this->documentId);

            if (!$document || in_array($document->status, ['signed', 'revoked'], true)) {
                return;
            }

            // Status transisi internal worker tidak perlu dicatat sebagai log aktivitas
            Document::withoutEvents(function () use ($document): void {
                $document->update([
                    'status'        => 'processing',
                    'error_message' => null,
                ]);
            });

            $tempPath = (string) $document->temp_file_path;
            if ($tempPath === '' || !Storage::disk('local')->exists($tempPath)) {
                $this->markAsFailed($document, 'Berkas sementara tidak ditemukan di penyimpanan server.');
                return;
            }

            try {
                $absolutePath = Storage::disk('local')->path($tempPath);
                $extension = (string) ($document->file_extension ?: pathinfo($tempPath, PATHINFO_EXTENSION));

                // 1. Ekstraksi unit & hitung Canonical Content Root Hash
                $extracted = $extractionService->extractAndHash($absolutePath, $extension);
                $canonicalHash = $extracted['file_hash'];
                $units = $extracted['units'];

                // 2. Tandatangani hash menggunakan Ed25519 private.pem
                $signatureHex = $signingKeyService->signDigest($canonicalHash);

                // 3. Simpan units, generate nomor unik dokumen, & finalize status secara atomik
                $finalizedMeta = DB::transaction(function () use (
                    $document,
                    $documentNumberService,
                    $canonicalHash,
                    $signatureHex,
                    $units
                ): ?array {
                    /** @var Document $locked */
                    $locked = Document::query()
                        ->with(['category:id,bidang,name', 'uploader:id,name,username,bidang'])
                        ->whereKey($document->id)
                        ->lockForUpdate()
                        ->firstOrFail();

                    if (in_array($locked->status, ['signed', 'revoked'], true)) {
                        return null;
                    }

                    $signedAt = now();
                    $documentNumber = $locked->document_number
                        ?: $documentNumberService->generate($locked, $signedAt->copy()->timezone('Asia/Makassar'));

                    DocumentUnit::query()->where('document_id', $locked->id)->delete();

                    $unitRows = array_map(fn (array $unit): array => [
                        'document_id'  => $locked->id,
                        'unit_index'   => $unit['unit_index'],
                        'unit_type'    => $unit['unit_type'],
                        'unit_label'   => $unit['unit_label'],
                        'unit_hash'    => $unit['unit_hash'],
                        'unit_content' => $unit['unit_content'],
                        'created_at'   => $signedAt,
                        'updated_at'   => $signedAt,
                    ], $units);

                    foreach (array_chunk($unitRows, 250) as $chunk) {
                        DocumentUnit::query()->insert($chunk);
                    }

                    $locked->update([
                        'document_number' => $documentNumber,
                        'file_hash'       => $canonicalHash,
                        'file_signature'  => $signatureHex,
                        'unit_count'      => count($units),
                        'status'          => 'signed',
                        'signed_at'       => $signedAt,
                        'error_message'   => null,
                    ]);

                    return [
                        'document_number' => $documentNumber,
                        'file_hash'       => $canonicalHash,
                        'file_signature'  => $signatureHex,
                        'signed_at'       => $signedAt->toIso8601String(),
                        'signer'          => (string) ($locked->uploader?->name ?? 'Pegawai'),
                        'bidang'          => (string) ($locked->uploader?->bidang ?? $locked->category?->bidang ?? 'Bidang'),
                        'category'        => (string) ($locked->category?->name ?? 'Dokumen'),
                    ];
                });

                // 4. Sisipkan metadata digital ke dalam berkas (PDF, DOCX, XLSX) untuk diunduh pegawai
                if ($finalizedMeta !== null && Storage::disk('local')->exists($tempPath)) {
                    $metadataService->injectMetadata($absolutePath, $extension, $finalizedMeta);
                }
            } catch (RuntimeException $e) {
                $this->markAsFailed($document, $e->getMessage());
            } catch (Throwable $e) {
                Log::error('Gagal memproses penandatanganan dokumen.', [
                    'document_id' => $this->documentId,
                    'error'       => $e->getMessage(),
                ]);

                if ($this->attempts() >= $this->tries) {
                    $this->markAsFailed($document, 'Terjadi kesalahan internal saat memproses tanda tangan digital.');
                }

                throw $e;
            }
        } finally {
            $extractionService->flushCache();
            Document::clearOriginRequestContext();
        }
    }

    public function failed(Throwable $exception): void
    {
        Document::setOriginRequestContext($this->originIp, $this->originUserAgent);

        try {
            $document = Document::query()->with('uploader:id,name,username')->find($this->documentId);
            if ($document && !in_array($document->status, ['signed', 'revoked', 'failed'], true)) {
                $this->markAsFailed($document, 'Pemrosesan tanda tangan dokumen gagal setelah beberapa kali percobaan.');
            }
        } finally {
            Document::clearOriginRequestContext();
        }
    }

    private function markAsFailed(Document $document, string $reason): void
    {
        $document->update([
            'status'        => 'failed',
            'error_message' => mb_substr(trim($reason), 0, 1000),
        ]);
    }
}