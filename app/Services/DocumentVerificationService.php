<?php

namespace App\Services;

use App\Models\Document;
use App\Models\DocumentUnit;
use RuntimeException;
use Throwable;

class DocumentVerificationService
{
    private const MAX_DIFF_LINES_PER_UNIT = 400;
    private const MAX_DOCX_STREAM_DIFF_ITEMS = 2500;
    private const SUPPORTED_EXTENSIONS = ['pdf', 'docx', 'xlsx', 'csv'];

    public function __construct(
        private readonly DocumentMetadataService $metadataService,
        private readonly DocumentExtractionService $extractionService,
        private readonly SigningKeyService $signingKeyService,
    ) {}

    /**
     * Verifikasi keaslian dan integritas berkas yang diunggah publik secara idempoten.
     *
     * @return array{
     *   status: 'valid'|'modified'|'revoked'|'unregistered',
     *   title: string,
     *   summary: string,
     *   cryptographic_valid: bool,
     *   content_intact: bool,
     *   document_id: string|null,
     *   document: array<string, mixed>|null,
     *   comparison: array<string, mixed>|null
     * }
     */
    public function verifyUploadedFile(string $absolutePath, string $extension, string $originalFilename): array
    {
        $ext = strtolower(trim($extension));

        if (!in_array($ext, self::SUPPORTED_EXTENSIONS, true) || !is_file($absolutePath) || !is_readable($absolutePath)) {
            return [
                'status'              => 'unregistered',
                'title'               => 'Dokumen Tidak Terdaftar',
                'summary'             => 'Berkas tidak dapat diakses atau format dokumen tidak didukung oleh sistem verifikasi SIVALDEN.',
                'cryptographic_valid' => false,
                'content_intact'      => false,
                'document_id'         => null,
                'document'            => null,
                'comparison'          => null,
            ];
        }

        try {
            $embeddedMeta = null;
            try {
                $embeddedMeta = $this->metadataService->extractEmbeddedMetadata($absolutePath, $ext);
            } catch (Throwable) {
                $embeddedMeta = null;
            }

            $embeddedDocNumber = is_array($embeddedMeta) && isset($embeddedMeta['document_number'])
                ? trim((string) $embeddedMeta['document_number'])
                : '';

            $extractionError = null;
            $extracted = null;

            try {
                $extracted = $this->extractionService->extractAndHash($absolutePath, $ext);
            } catch (RuntimeException $e) {
                $extractionError = $e->getMessage();
            } catch (Throwable) {
                $extractionError = 'Struktur berkas tidak dapat diproses oleh sistem verifikasi.';
            }

            // 1. Cari dokumen berdasarkan nomor dokumen tertanam; fallback ke root hash;
            //    lalu fallback ke pola nomor dokumen pada nama berkas jika arsip rusak/terpotong.
            /** @var Document|null $document */
            $document = null;
            if ($embeddedDocNumber !== '') {
                $document = Document::query()
                    ->with(['category:id,name', 'uploader:id,name,bidang', 'revoker:id,name', 'units'])
                    ->where('document_number', $embeddedDocNumber)
                    ->whereIn('status', ['signed', 'revoked'])
                    ->first();
            }

            if (!$document && is_array($extracted)) {
                $document = Document::query()
                    ->with(['category:id,name', 'uploader:id,name,bidang', 'revoker:id,name', 'units'])
                    ->where('file_hash', $extracted['file_hash'])
                    ->whereIn('status', ['signed', 'revoked'])
                    ->orderByDesc('signed_at')
                    ->first();
            }

            $safeBasename = basename(str_replace('\\', '/', $originalFilename));
            if (!$document && preg_match('/^([A-Z0-9]+-[A-Z0-9]+-\d{8}-\d{4}-\d{4})_/i', $safeBasename, $fnMatches)) {
                $document = Document::query()
                    ->with(['category:id,name', 'uploader:id,name,bidang', 'revoker:id,name', 'units'])
                    ->where('document_number', strtoupper($fnMatches[1]))
                    ->whereIn('status', ['signed', 'revoked'])
                    ->first();
            }

            // 2. Dokumen tidak ditemukan di registri SIVALDEN
            if (!$document) {
                $reason = $embeddedDocNumber !== ''
                    ? "Nomor dokumen {$embeddedDocNumber} yang tertanam pada berkas tidak terdaftar atau tidak sah di sistem SIVALDEN."
                    : ($extractionError
                        ? "Berkas tidak dapat diproses ({$extractionError}) dan tidak memiliki identitas tanda tangan digital SIVALDEN."
                        : 'Berkas ini tidak memiliki tanda tangan digital SIVALDEN yang terdaftar pada sistem Pemerintah Kota Denpasar.');

                return [
                    'status'              => 'unregistered',
                    'title'               => 'Dokumen Tidak Terdaftar',
                    'summary'             => $reason,
                    'cryptographic_valid' => false,
                    'content_intact'      => false,
                    'document_id'         => null,
                    'document'            => null,
                    'comparison'          => null,
                ];
            }

            $docPayload = $this->formatDocumentMetadata($document, $extracted['file_hash'] ?? null);

            // 3. Verifikasi tanda tangan Ed25519 di database terhadap file_hash asli
            $dbSignatureValid = $document->file_hash !== null
                && $document->file_signature !== null
                && $this->signingKeyService->verifyDigest($document->file_hash, $document->file_signature);

            // Periksa kecocokan ekstensi & isi konten berkas unggahan
            $extensionMatches = strtolower((string) $document->file_extension) === $ext;
            $contentIntact = $extensionMatches
                && is_array($extracted)
                && hash_equals((string) $document->file_hash, $extracted['file_hash']);

            // Untuk .docx, jika Word mengubah tag <w:lastRenderedPageBreak/> saat Save/Undo
            // namun 100% isi paragraf, tabel, dan biner gambar tetap identik, anggap konten tetap utuh.
            if (!$contentIntact && $extensionMatches && $ext === 'docx' && is_array($extracted)) {
                $contentIntact = $this->isDocxContentSemanticallyIntact($document, $extracted['units']);
            }

            // 4. Status Dicabut (Revoked)
            if ($document->status === 'revoked') {
                $revokedAtText = $document->revoked_at
                    ? $document->revoked_at->copy()->timezone('Asia/Makassar')->translatedFormat('d M Y, H.i') . ' WITA'
                    : '-';
                $reasonText = $document->revoked_reason
                    ? " Alasan pencabutan: {$document->revoked_reason}."
                    : '';

                return [
                    'status'              => 'revoked',
                    'title'               => 'Tanda Tangan Dokumen Telah Dicabut',
                    'summary'             => "Dokumen {$document->document_number} terdaftar di SIVALDEN, namun validitas tanda tangannya telah dicabut pada {$revokedAtText}.",
                    'cryptographic_valid' => false,
                    'content_intact'      => false,
                    'document_id'         => $document->id,
                    'document'            => $docPayload,
                    'comparison'          => null,
                ];
            }

            // 5. Verifikasi tanda tangan Ed25519 & keutuhan isi (hanya untuk dokumen berstatus 'signed')
            $dbSignatureValid = $document->file_hash !== null
                && $document->file_signature !== null
                && $this->signingKeyService->verifyDigest($document->file_hash, $document->file_signature);

            $extensionMatches = strtolower((string) $document->file_extension) === $ext;
            $contentIntact = $extensionMatches
                && is_array($extracted)
                && hash_equals((string) $document->file_hash, $extracted['file_hash']);

            if (!$contentIntact && $extensionMatches && $ext === 'docx' && is_array($extracted)) {
                $contentIntact = $this->isDocxContentSemanticallyIntact($document, $extracted['units']);
            }

            // 6. Status Valid & Utuh
            if ($dbSignatureValid && $contentIntact) {
                return [
                    'status'              => 'valid',
                    'title'               => 'Dokumen Asli & Terverifikasi Sah',
                    'summary'             => 'Tanda tangan digital Ed25519 terverifikasi sah dan seluruh isi dokumen terbukti utuh tanpa perubahan sejak ditandatangani.',
                    'cryptographic_valid' => true,
                    'content_intact'      => true,
                    'document_id'         => $document->id,
                    'document'            => $docPayload,
                    'comparison'          => null,
                ];
            }

            // 7. Isi berkas utuh, tetapi tanda tangan Ed25519 di database gagal diverifikasi
            if ($contentIntact && !$dbSignatureValid) {
                return [
                    'status'              => 'modified',
                    'title'               => 'Tanda Tangan Digital Tidak Valid',
                    'summary'             => 'Isi berkas cocok dengan hash SHA-256 yang tercatat, namun verifikasi tanda tangan kriptografi Ed25519 gagal (periksa konsistensi kunci penandatanganan server).',
                    'cryptographic_valid' => false,
                    'content_intact'      => true,
                    'document_id'         => $document->id,
                    'document'            => $docPayload,
                    'comparison'          => null,
                ];
            }

            // 8. Status Dimodifikasi / Integritas Konten Gagal
            $comparison = $this->buildComparisonReport($document, $extracted['units'] ?? [], $extractionError, $extensionMatches, $absolutePath);

            return [
                'status'              => 'modified',
                'title'               => 'Dokumen Telah Dimodifikasi (Tidak Valid)',
                'summary'             => 'Identitas nomor dokumen ditemukan, namun sidik jari konten SHA-256 tidak cocok dengan versi asli yang ditandatangani.',
                'cryptographic_valid' => false,
                'content_intact'      => false,
                'document_id'         => $document->id,
                'document'            => $docPayload,
                'comparison'          => $comparison,
            ];
        } finally {
            $this->extractionService->flushCache();
        }
    }

    /**
     * Verifikasi apakah seluruh teks paragraf/tabel dan biner gambar pada .docx identik 100%
     * meskipun Word menggeser tag pemisah halaman (<w:lastRenderedPageBreak/>) saat Undo/Save.
     *
     * @param array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}> $uploadedUnits
     */
    private function isDocxContentSemanticallyIntact(Document $document, array $uploadedUnits): bool
    {
        $origTextLines = [];
        $origMediaHashes = [];

        foreach ($document->units->sortBy('unit_index') as $origUnit) {
            if ($origUnit->unit_type === 'media') {
                $binHash = trim((string) ($origUnit->unit_content ?? ''));
                if ($binHash === '') {
                    return false;
                }
                $origMediaHashes[] = $binHash;
            } else {
                $lines = explode("\n", str_replace(["\r\n", "\r"], "\n", (string) ($origUnit->unit_content ?? '')));
                foreach ($lines as $line) {
                    if (trim($line) !== '') {
                        $origTextLines[] = $line;
                    }
                }
            }
        }

        $upTextLines = [];
        $upMediaHashes = [];

        foreach ($uploadedUnits as $upUnit) {
            if ($upUnit['unit_type'] === 'media') {
                $binHash = trim((string) ($upUnit['unit_content'] ?? ''));
                if ($binHash === '') {
                    return false;
                }
                $upMediaHashes[] = $binHash;
            } else {
                $lines = explode("\n", str_replace(["\r\n", "\r"], "\n", (string) ($upUnit['unit_content'] ?? '')));
                foreach ($lines as $line) {
                    if (trim($line) !== '') {
                        $upTextLines[] = $line;
                    }
                }
            }
        }

        if ($origTextLines !== $upTextLines) {
            return false;
        }

        sort($origMediaHashes, SORT_STRING);
        sort($upMediaHashes, SORT_STRING);

        return $origMediaHashes === $upMediaHashes;
    }

    /**
     * @return array<string, mixed>
     */
    private function formatDocumentMetadata(Document $document, ?string $uploadedHash): array
    {
        $signedAt = $document->signed_at
            ? $document->signed_at->copy()->timezone('Asia/Makassar')->translatedFormat('d M Y, H.i') . ' WITA'
            : '-';

        $revokedAt = $document->revoked_at
            ? $document->revoked_at->copy()->timezone('Asia/Makassar')->translatedFormat('d M Y, H.i') . ' WITA'
            : null;

        return [
            'document_number'   => $document->document_number,
            'title'             => $document->name,
            'original_filename' => $document->original_filename,
            'file_extension'    => strtoupper((string) $document->file_extension),
            'category'          => $document->category?->name ?? '-',
            'bidang'            => $document->uploader?->bidang ?? '-',
            'signer'            => $document->uploader?->name ?? '-',
            'signed_at'         => $signedAt,
            'revoked_at'        => $revokedAt,
            'revoked_by'        => $document->revoker?->name,
            'revoked_reason'    => $document->revoked_reason,
            'unit_count'        => (int) $document->unit_count,
            'original_sha256'   => $document->file_hash,
            'uploaded_sha256'   => $uploadedHash,
            'signature_preview' => $document->file_signature
                ? substr($document->file_signature, 0, 24) . '…' . substr($document->file_signature, -16)
                : '-',
        ];
    }

    /**
     * Bandingkan unit asli di PostgreSQL dengan unit hasil ekstraksi berkas yang diunggah.
     *
     * @param array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}> $uploadedUnits
     * @return array<string, mixed>
     */
    private function buildComparisonReport(
        Document $document,
        array $uploadedUnits,
        ?string $extractionError,
        bool $extensionMatches,
        string $uploadedAbsolutePath = ''
    ): array {
        if (!$extensionMatches) {
            return [
                'is_binary_only'   => true,
                'note'             => 'Ekstensi berkas yang diunggah berbeda dari format dokumen asli yang ditandatangani.',
                'unchanged_count'  => 0,
                'modified_count'   => (int) $document->unit_count,
                'removed_count'    => 0,
                'added_count'      => 0,
                'units'            => [],
            ];
        }

        if ($extractionError !== null || $uploadedUnits === []) {
            return [
                'is_binary_only'   => true,
                'note'             => $extractionError
                    ? "Berkas unggahan tidak dapat diekstrak strukturnya ({$extractionError}), sehingga rincian bagian yang diubah tidak dapat ditampilkan."
                    : 'Struktur konten berkas unggahan kosong atau rusak.',
                'unchanged_count'  => 0,
                'modified_count'   => (int) $document->unit_count,
                'removed_count'    => 0,
                'added_count'      => 0,
                'units'            => [],
            ];
        }

        /** @var array<int, DocumentUnit> $originalNonMedia */
        $originalNonMedia = [];
        /** @var array<int, DocumentUnit> $originalMedia */
        $originalMedia = [];

        foreach ($document->units as $origUnit) {
            if ($origUnit->unit_type === 'media') {
                $originalMedia[] = $origUnit;
            } else {
                $originalNonMedia[(int) $origUnit->unit_index] = $origUnit;
            }
        }

        $uploadedNonMedia = [];
        $uploadedMedia = [];

        foreach ($uploadedUnits as $upUnit) {
            if ($upUnit['unit_type'] === 'media') {
                $uploadedMedia[] = $upUnit;
            } else {
                $uploadedNonMedia[(int) $upUnit['unit_index']] = $upUnit;
            }
        }

        ksort($originalNonMedia, SORT_NUMERIC);
        ksort($uploadedNonMedia, SORT_NUMERIC);

        $unchangedCount = 0;
        $modifiedCount = 0;
        $removedCount = 0;
        $addedCount = 0;
        $isPdf = strtolower((string) $document->file_extension) === 'pdf';
        $isBinaryOnly = count($originalNonMedia) === 1
            && isset($originalNonMedia[1])
            && $originalNonMedia[1]->unit_type === 'raw_file';

        $pdfVisualDiagnostics = $isPdf && $uploadedAbsolutePath !== ''
            ? $this->extractionService->inspectPdfVisualIndicators($uploadedAbsolutePath)
            : ['total_pages' => 0, 'page_notes' => [], 'raw_file_note' => null];

        $unitReports = [];
        $isDocxFlow = strtolower((string) $document->file_extension) === 'docx'
            && $originalNonMedia !== [];
        $isXlsxFlow = strtolower((string) $document->file_extension) === 'xlsx'
            && $originalNonMedia !== [];

        // 1. Bandingkan unit teks/halaman/sheet/chunk
        if ($isDocxFlow) {
            $docxSummary = $this->buildDocxFlowComparison(
                $originalNonMedia,
                $uploadedNonMedia,
                $unitReports,
                $unchangedCount,
                $modifiedCount,
                $removedCount,
                $addedCount
            );
        } elseif ($isXlsxFlow) {
            $docxSummary = null;
            $this->buildXlsxSheetComparison(
                $originalNonMedia,
                $uploadedNonMedia,
                $unitReports,
                $unchangedCount,
                $modifiedCount,
                $removedCount,
                $addedCount
            );
        } else {
            $docxSummary = null;
            $nonMediaIndexes = array_values(array_unique(array_merge(
                array_keys($originalNonMedia),
                array_keys($uploadedNonMedia)
            )));
            sort($nonMediaIndexes, SORT_NUMERIC);

            foreach ($nonMediaIndexes as $idx) {
                $orig = $originalNonMedia[$idx] ?? null;
                $up = $uploadedNonMedia[$idx] ?? null;

                if ($orig !== null && $up !== null) {
                    $sameType = $orig->unit_type === $up['unit_type'];
                    $sameHash = $sameType && hash_equals((string) $orig->unit_hash, (string) $up['unit_hash']);

                    if ($sameHash) {
                        $unchangedCount++;
                        $unitReports[] = [
                            'unit_index'   => $idx,
                            'unit_type'    => $orig->unit_type,
                            'unit_label'   => $orig->unit_label,
                            'status'       => 'unchanged',
                            'status_label' => 'Utuh / Sesuai',
                            'note'         => null,
                            'changes'      => [],
                        ];
                        continue;
                    }

                    $modifiedCount++;
                    $note = null;
                    $changes = [];

                    if ($orig->unit_type === 'raw_file' || $up['unit_type'] === 'raw_file') {
                        $note = $pdfVisualDiagnostics['raw_file_note']
                            ?? 'Berkas PDF non-teks / hasil pindaian (scan) telah mengalami perubahan biner. Perbandingan teks tidak tersedia untuk dokumen hasil scan.';
                    } else {
                        $origText = (string) ($orig->unit_content ?? '');
                        $upText = (string) ($up['unit_content'] ?? '');
                        $diffResult = $this->computeStructuredChanges($origText, $upText, $orig->unit_type);
                        $changes = $diffResult['changes'];
                        $note = $diffResult['note'];

                        if ($isPdf) {
                            $pageVisualNote = $pdfVisualDiagnostics['page_notes'][$idx] ?? null;
                            if ($changes === [] && $note === null) {
                                $note = $pageVisualNote
                                    ?? 'Isi teks pada halaman ini tetap sama, tetapi terdeteksi perubahan pada elemen visual, coretan, anotasi, atau tata letak halaman.';
                            } elseif ($changes !== [] && $pageVisualNote !== null && !str_starts_with($pageVisualNote, 'Isi teks pada halaman ini tetap sama')) {
                                $note = $note !== null ? "{$note} Selain itu, {$pageVisualNote}" : $pageVisualNote;
                            }
                        } elseif ($changes === [] && $note === null) {
                            $note = 'Terdeteksi perubahan pada struktur atau karakter tersembunyi di bagian ini.';
                        }
                    }

                    $unitReports[] = [
                        'unit_index'   => $idx,
                        'unit_type'    => $orig->unit_type,
                        'unit_label'   => $orig->unit_label,
                        'status'       => 'modified',
                        'status_label' => 'Dimodifikasi',
                        'note'         => $note,
                        'changes'      => $changes,
                    ];
                } elseif ($orig !== null) {
                    $removedCount++;
                    $unitReports[] = [
                        'unit_index'   => $idx,
                        'unit_type'    => $orig->unit_type,
                        'unit_label'   => $orig->unit_label,
                        'status'       => 'removed',
                        'status_label' => 'Dihapus',
                        'note'         => 'Bagian dokumen ini ada pada dokumen asli, tetapi dihapus pada berkas yang diunggah.',
                        'changes'      => [],
                    ];
                } elseif ($up !== null) {
                    $addedCount++;
                    $unitReports[] = [
                        'unit_index'   => $idx,
                        'unit_type'    => $up['unit_type'],
                        'unit_label'   => $up['unit_label'],
                        'status'       => 'added',
                        'status_label' => 'Ditambahkan',
                        'note'         => 'Bagian dokumen baru ini tidak ada pada dokumen asli yang ditandatangani.',
                        'changes'      => [],
                    ];
                }
            }
        }

        // 2. Bandingkan unit media/gambar berdasarkan sidik jari biner (tahan terhadap rename image1 -> image2)
        $matchedUpMediaKeys = [];
        $unmatchedOrigMedia = [];

        foreach ($originalMedia as $origMedia) {
            $matchedKey = null;

            foreach ($uploadedMedia as $uKey => $upMedia) {
                if (isset($matchedUpMediaKeys[$uKey])) {
                    continue;
                }
                if ($this->matchesOriginalMediaUnit($origMedia, $upMedia)) {
                    $matchedKey = $uKey;
                    break;
                }
            }

            if ($matchedKey !== null) {
                $matchedUpMediaKeys[$matchedKey] = true;
                $unchangedCount++;
                $unitReports[] = [
                    'unit_index'   => (int) $origMedia->unit_index,
                    'unit_type'    => 'media',
                    'unit_label'   => $origMedia->unit_label,
                    'status'       => 'unchanged',
                    'status_label' => 'Utuh / Sesuai',
                    'note'         => null,
                    'changes'      => [],
                ];
            } else {
                $unmatchedOrigMedia[] = $origMedia;
            }
        }

        $unmatchedUpMedia = [];
        foreach ($uploadedMedia as $uKey => $upMedia) {
            if (!isset($matchedUpMediaKeys[$uKey])) {
                $unmatchedUpMedia[] = $upMedia;
            }
        }

        $replacedMediaCount = min(count($unmatchedOrigMedia), count($unmatchedUpMedia));

        for ($i = 0; $i < $replacedMediaCount; $i++) {
            $origMedia = $unmatchedOrigMedia[$i];
            $modifiedCount++;
            $unitReports[] = [
                'unit_index'   => (int) $origMedia->unit_index,
                'unit_type'    => 'media',
                'unit_label'   => $origMedia->unit_label,
                'status'       => 'modified',
                'status_label' => 'Dimodifikasi',
                'note'         => 'Berkas gambar / tanda tangan visual tertanam di dalam dokumen telah diubah, diganti, atau dikompresi ulang.',
                'changes'      => [],
            ];
        }

        for ($i = $replacedMediaCount; $i < count($unmatchedOrigMedia); $i++) {
            $origMedia = $unmatchedOrigMedia[$i];
            $removedCount++;
            $unitReports[] = [
                'unit_index'   => (int) $origMedia->unit_index,
                'unit_type'    => 'media',
                'unit_label'   => $origMedia->unit_label,
                'status'       => 'removed',
                'status_label' => 'Dihapus',
                'note'         => 'Berkas gambar / media ini ada pada dokumen asli, tetapi dihapus pada berkas yang diunggah.',
                'changes'      => [],
            ];
        }

        for ($i = $replacedMediaCount; $i < count($unmatchedUpMedia); $i++) {
            $upMedia = $unmatchedUpMedia[$i];
            $addedCount++;
            $unitReports[] = [
                'unit_index'   => (int) $upMedia['unit_index'],
                'unit_type'    => 'media',
                'unit_label'   => $upMedia['unit_label'],
                'status'       => 'added',
                'status_label' => 'Ditambahkan',
                'note'         => 'Berkas gambar / media baru ini tidak ada pada dokumen asli yang ditandatangani.',
                'changes'      => [],
            ];
        }

        usort($unitReports, static fn (array $a, array $b): int => $a['unit_index'] <=> $b['unit_index']);

        $topNote = null;
        if ($isBinaryOnly) {
            $topNote = $pdfVisualDiagnostics['raw_file_note']
                ?? 'Dokumen ini merupakan PDF non-teks / hasil scan sehingga integritas diverifikasi pada keseluruhan byte berkas.';
        } elseif ($docxSummary !== null) {
            $topNote = $docxSummary;
        } elseif ($isPdf && count($originalNonMedia) !== count($uploadedNonMedia)) {
            $origPages = count($originalNonMedia);
            $upPages = count($uploadedNonMedia);
            $topNote = "Jumlah halaman PDF berubah dari {$origPages} halaman pada dokumen asli menjadi {$upPages} halaman pada berkas yang diunggah.";
        } elseif ($modifiedCount === 0 && $removedCount === 0 && $addedCount === 0) {
            $topNote = 'Isi teks dan gambar utama sama dengan dokumen asli, namun terdeteksi perubahan pada tata letak, pemisah halaman, atau metadata internal berkas.';
        }

        return [
            'is_binary_only'  => $isBinaryOnly,
            'note'            => $topNote,
            'unchanged_count' => $unchangedCount,
            'modified_count'  => $modifiedCount,
            'removed_count'   => $removedCount,
            'added_count'     => $addedCount,
            'units'           => $unitReports,
        ];
    }

    /**
     * Bandingkan worksheet Excel (.xlsx) berdasarkan nama sheet sehingga penyisipan
     * atau penghapusan sheet di bagian tengah tidak membuat sheet asli di belakangnya
     * ikut terdeteksi dimodifikasi.
     *
     * @param array<int, DocumentUnit> $originalNonMedia
     * @param array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}> $uploadedNonMedia
     * @param array<int, array<string, mixed>> $unitReports
     */
    private function buildXlsxSheetComparison(
        array $originalNonMedia,
        array $uploadedNonMedia,
        array &$unitReports,
        int &$unchangedCount,
        int &$modifiedCount,
        int &$removedCount,
        int &$addedCount
    ): void {
        $origByName = [];
        foreach ($originalNonMedia as $origUnit) {
            $name = $this->extractXlsxSheetName((string) $origUnit->unit_label);
            if ($name !== '' && !isset($origByName[$name])) {
                $origByName[$name] = $origUnit;
            }
        }

        $upByName = [];
        foreach ($uploadedNonMedia as $upUnit) {
            $name = $this->extractXlsxSheetName((string) $upUnit['unit_label']);
            if ($name !== '' && !isset($upByName[$name])) {
                $upByName[$name] = $upUnit;
            }
        }

        $matchedOrigIds = [];
        $matchedUpIndices = [];

        foreach ($origByName as $name => $origUnit) {
            if (!isset($upByName[$name])) {
                continue;
            }

            $upUnit = $upByName[$name];
            $matchedOrigIds[(int) $origUnit->unit_index] = true;
            $matchedUpIndices[(int) $upUnit['unit_index']] = true;

            $origText = (string) ($origUnit->unit_content ?? '');
            $upText = (string) ($upUnit['unit_content'] ?? '');

            if ($origText === $upText) {
                $unchangedCount++;
                $unitReports[] = [
                    'unit_index'   => (int) $origUnit->unit_index,
                    'unit_type'    => 'sheet',
                    'unit_label'   => $origUnit->unit_label,
                    'status'       => 'unchanged',
                    'status_label' => 'Utuh / Sesuai',
                    'note'         => null,
                    'changes'      => [],
                ];
            } else {
                $modifiedCount++;
                $diffResult = $this->computeStructuredChanges($origText, $upText, 'sheet');
                $unitReports[] = [
                    'unit_index'   => (int) $origUnit->unit_index,
                    'unit_type'    => 'sheet',
                    'unit_label'   => $origUnit->unit_label,
                    'status'       => 'modified',
                    'status_label' => 'Dimodifikasi',
                    'note'         => $diffResult['note'] ?? ($diffResult['changes'] === [] ? 'Terdeteksi perubahan pada isi sheet ini.' : null),
                    'changes'      => $diffResult['changes'],
                ];
            }
        }

        $unmatchedOrig = [];
        foreach ($originalNonMedia as $origUnit) {
            if (!isset($matchedOrigIds[(int) $origUnit->unit_index])) {
                $unmatchedOrig[] = $origUnit;
            }
        }

        $unmatchedUp = [];
        foreach ($uploadedNonMedia as $upUnit) {
            if (!isset($matchedUpIndices[(int) $upUnit['unit_index']])) {
                $unmatchedUp[] = $upUnit;
            }
        }

        $pairedCount = min(count($unmatchedOrig), count($unmatchedUp));
        for ($i = 0; $i < $pairedCount; $i++) {
            $origUnit = $unmatchedOrig[$i];
            $upUnit = $unmatchedUp[$i];
            $origText = (string) ($origUnit->unit_content ?? '');
            $upText = (string) ($upUnit['unit_content'] ?? '');

            $modifiedCount++;
            if ($origText === $upText) {
                $unitReports[] = [
                    'unit_index'   => (int) $origUnit->unit_index,
                    'unit_type'    => 'sheet',
                    'unit_label'   => "{$origUnit->unit_label} → {$upUnit['unit_label']}",
                    'status'       => 'modified',
                    'status_label' => 'Dimodifikasi',
                    'note'         => 'Nama sheet diubah dari dokumen asli, namun seluruh isi sel di dalamnya tetap sama.',
                    'changes'      => [],
                ];
            } else {
                $diffResult = $this->computeStructuredChanges($origText, $upText, 'sheet');
                $unitReports[] = [
                    'unit_index'   => (int) $origUnit->unit_index,
                    'unit_type'    => 'sheet',
                    'unit_label'   => "{$origUnit->unit_label} → {$upUnit['unit_label']}",
                    'status'       => 'modified',
                    'status_label' => 'Dimodifikasi',
                    'note'         => $diffResult['note'] ?? ($diffResult['changes'] === [] ? 'Nama dan isi sheet ini mengalami perubahan.' : null),
                    'changes'      => $diffResult['changes'],
                ];
            }
        }

        for ($i = $pairedCount; $i < count($unmatchedOrig); $i++) {
            $origUnit = $unmatchedOrig[$i];
            $removedCount++;
            $unitReports[] = [
                'unit_index'   => (int) $origUnit->unit_index,
                'unit_type'    => 'sheet',
                'unit_label'   => $origUnit->unit_label,
                'status'       => 'removed',
                'status_label' => 'Dihapus',
                'note'         => 'Sheet ini ada pada berkas Excel asli, tetapi dihapus pada berkas yang diunggah.',
                'changes'      => [],
            ];
        }

        for ($i = $pairedCount; $i < count($unmatchedUp); $i++) {
            $upUnit = $unmatchedUp[$i];
            $addedCount++;
            $unitReports[] = [
                'unit_index'   => (int) $upUnit['unit_index'],
                'unit_type'    => 'sheet',
                'unit_label'   => $upUnit['unit_label'],
                'status'       => 'added',
                'status_label' => 'Ditambahkan',
                'note'         => 'Sheet baru ini ditambahkan pada berkas Excel yang diunggah.',
                'changes'      => [],
            ];
        }
    }

    private function extractXlsxSheetName(string $unitLabel): string
    {
        if (preg_match('/^Sheet\s+\d+:\s*(.+)$/u', trim($unitLabel), $m)) {
            return trim($m[1]);
        }

        return trim($unitLabel);
    }

    /**
     * Bandingkan dokumen Word (.docx) secara lintas halaman (flow-aware) berdasarkan isi paragraf/tabel,
     * sehingga pergeseran halaman akibat penghapusan gambar atau paragraf tidak memicu false positive.
     *
     * @param array<int, DocumentUnit> $originalNonMedia
     * @param array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}> $uploadedNonMedia
     * @param array<int, array<string, mixed>> $unitReports
     */
    private function buildDocxFlowComparison(
        array $originalNonMedia,
        array $uploadedNonMedia,
        array &$unitReports,
        int &$unchangedCount,
        int &$modifiedCount,
        int &$removedCount,
        int &$addedCount
    ): ?string {
        $origItems = [];
        foreach ($originalNonMedia as $unitIndex => $origUnit) {
            $lines = explode("\n", str_replace(["\r\n", "\r"], "\n", (string) ($origUnit->unit_content ?? '')));
            foreach ($lines as $lineIdx => $rawLine) {
                if (trim($rawLine) === '') {
                    continue;
                }
                $parsed = $this->extractLineLocation($rawLine, $lineIdx + 1, 'page');
                $origItems[] = [
                    'unit_index' => (int) $unitIndex,
                    'unit_label' => (string) $origUnit->unit_label,
                    'location'   => $parsed['location'],
                    'clean_text' => $parsed['clean_text'],
                ];
            }
        }

        $upItems = [];
        foreach ($uploadedNonMedia as $unitIndex => $upUnit) {
            $lines = explode("\n", str_replace(["\r\n", "\r"], "\n", (string) ($upUnit['unit_content'] ?? '')));
            foreach ($lines as $lineIdx => $rawLine) {
                if (trim($rawLine) === '') {
                    continue;
                }
                $parsed = $this->extractLineLocation($rawLine, $lineIdx + 1, 'page');
                $upItems[] = [
                    'unit_index' => (int) $unitIndex,
                    'unit_label' => (string) $upUnit['unit_label'],
                    'location'   => $parsed['location'],
                    'clean_text' => $parsed['clean_text'],
                ];
            }
        }

        $streamResult = $this->computeDocxStreamChanges($origItems, $upItems);
        $changesByUnit = [];
        $overflowChanges = [];

        foreach ($streamResult['changes'] as $entry) {
            $targetUnitIdx = $entry['unit_index'];
            if ($targetUnitIdx !== null && isset($originalNonMedia[$targetUnitIdx])) {
                $changesByUnit[$targetUnitIdx][] = $entry['change'];
            } else {
                $overflowChanges[] = $entry;
            }
        }

        foreach ($originalNonMedia as $unitIndex => $origUnit) {
            $unitChanges = $changesByUnit[(int) $unitIndex] ?? [];
            if ($unitChanges !== []) {
                $modifiedCount++;
                $unitReports[] = [
                    'unit_index'   => (int) $unitIndex,
                    'unit_type'    => $origUnit->unit_type,
                    'unit_label'   => $origUnit->unit_label,
                    'status'       => 'modified',
                    'status_label' => 'Dimodifikasi',
                    'note'         => null,
                    'changes'      => $unitChanges,
                ];
            } else {
                $unchangedCount++;
                $unitReports[] = [
                    'unit_index'   => (int) $unitIndex,
                    'unit_type'    => $origUnit->unit_type,
                    'unit_label'   => $origUnit->unit_label,
                    'status'       => 'unchanged',
                    'status_label' => 'Utuh / Sesuai',
                    'note'         => null,
                    'changes'      => [],
                ];
            }
        }

        if ($overflowChanges !== []) {
            $addedCount++;
            $lastOrigIdx = $originalNonMedia !== [] ? max(array_keys($originalNonMedia)) : 0;
            $unitReports[] = [
                'unit_index'   => $lastOrigIdx + 1,
                'unit_type'    => 'page',
                'unit_label'   => 'Halaman Tambahan',
                'status'       => 'added',
                'status_label' => 'Ditambahkan',
                'note'         => 'Terdapat penambahan konten baru di luar struktur halaman dokumen asli.',
                'changes'      => array_column($overflowChanges, 'change'),
            ];
        }

        return $streamResult['note'];
    }

    /**
     * Hitung diff lintas seluruh paragraf/tabel .docx dengan mencocokkan isi teks bersihnya
     * (mengabaikan pergeseran nomor paragraf/halaman).
     *
     * @param array<int, array{unit_index: int, unit_label: string, location: string, clean_text: string}> $origItems
     * @param array<int, array{unit_index: int, unit_label: string, location: string, clean_text: string}> $upItems
     * @return array{
     *   changes: array<int, array{
     *     unit_index: int|null,
     *     change: array{
     *       location: string,
     *       change_type: 'modified'|'removed'|'added',
     *       change_label: string,
     *       before_segments: array<int, array{text: string, changed: bool}>,
     *       after_segments: array<int, array{text: string, changed: bool}>
     *     }
     *   }>,
     *   note: string|null
     * }
     */
    private function computeDocxStreamChanges(array $origItems, array $upItems): array
    {
        $origTotal = count($origItems);
        $upTotal = count($upItems);

        // Pangkas prefiks dan sufiks blok yang isinya identik agar DP hanya memproses bagian yang berubah
        $prefix = 0;
        $maxPrefix = min($origTotal, $upTotal);
        while ($prefix < $maxPrefix && $origItems[$prefix]['clean_text'] === $upItems[$prefix]['clean_text']) {
            $prefix++;
        }

        $origEnd = $origTotal - 1;
        $upEnd = $upTotal - 1;
        while ($origEnd >= $prefix && $upEnd >= $prefix && $origItems[$origEnd]['clean_text'] === $upItems[$upEnd]['clean_text']) {
            $origEnd--;
            $upEnd--;
        }

        $midOrig = array_slice($origItems, $prefix, max(0, $origEnd - $prefix + 1));
        $midUp = array_slice($upItems, $prefix, max(0, $upEnd - $prefix + 1));

        $n = count($midOrig);
        $m = count($midUp);

        if ($n === 0 && $m === 0) {
            return [
                'changes' => [],
                'note'    => null,
            ];
        }

        if ($n > self::MAX_DOCX_STREAM_DIFF_ITEMS || $m > self::MAX_DOCX_STREAM_DIFF_ITEMS) {
            return [
                'changes' => [],
                'note'    => "Perubahan masif terdeteksi pada isi dokumen Word (rentang perubahan: {$n} blok asli vs {$m} blok unggahan).",
            ];
        }

        $dp = array_fill(0, $n + 1, array_fill(0, $m + 1, 0));
        for ($i = $n - 1; $i >= 0; $i--) {
            for ($j = $m - 1; $j >= 0; $j--) {
                if ($midOrig[$i]['clean_text'] === $midUp[$j]['clean_text']) {
                    $dp[$i][$j] = $dp[$i + 1][$j + 1] + 1;
                } else {
                    $dp[$i][$j] = max($dp[$i + 1][$j], $dp[$i][$j + 1]);
                }
            }
        }

        $rawOps = [];
        $i = 0;
        $j = 0;

        while ($i < $n && $j < $m) {
            if ($midOrig[$i]['clean_text'] === $midUp[$j]['clean_text']) {
                $rawOps[] = ['type' => 'context', 'orig' => $midOrig[$i], 'up' => $midUp[$j]];
                $i++;
                $j++;
            } elseif ($dp[$i + 1][$j] >= $dp[$i][$j + 1]) {
                $rawOps[] = ['type' => 'removed', 'orig' => $midOrig[$i], 'up' => null];
                $i++;
            } else {
                $rawOps[] = ['type' => 'added', 'orig' => null, 'up' => $midUp[$j]];
                $j++;
            }
        }

        while ($i < $n) {
            $rawOps[] = ['type' => 'removed', 'orig' => $midOrig[$i], 'up' => null];
            $i++;
        }

        while ($j < $m) {
            $rawOps[] = ['type' => 'added', 'orig' => null, 'up' => $midUp[$j]];
            $j++;
        }

        $results = [];
        $seenSignatures = [];
        $totalOps = count($rawOps);
        $cursor = 0;

        while ($cursor < $totalOps) {
            if ($rawOps[$cursor]['type'] === 'context') {
                $cursor++;
                continue;
            }

            $removedBlock = [];
            while ($cursor < $totalOps && $rawOps[$cursor]['type'] === 'removed') {
                $removedBlock[] = $rawOps[$cursor]['orig'];
                $cursor++;
            }

            $addedBlock = [];
            while ($cursor < $totalOps && $rawOps[$cursor]['type'] === 'added') {
                $addedBlock[] = $rawOps[$cursor]['up'];
                $cursor++;
            }

            $pairCount = min(count($removedBlock), count($addedBlock));

            // 1. Blok yang dimodifikasi
            for ($p = 0; $p < $pairCount; $p++) {
                $origItem = $removedBlock[$p];
                $upItem = $addedBlock[$p];
                $location = $origItem['location'] !== '' ? $origItem['location'] : $upItem['location'];

                $focusedDiffs = $this->extractChangedFragmentsOnly(
                    $origItem['clean_text'],
                    $upItem['clean_text']
                );

                foreach ($focusedDiffs as $fd) {
                    $dedupScope = "{$origItem['unit_index']}:{$location}";
                    if ($this->isDuplicateChange($seenSignatures, $dedupScope, 'modified', $fd['before_segments'], $fd['after_segments'])) {
                        continue;
                    }

                    $results[] = [
                        'unit_index' => $origItem['unit_index'],
                        'change'     => [
                            'location'        => $location,
                            'change_type'     => 'modified',
                            'change_label'    => 'Isi Diubah',
                            'before_segments' => $fd['before_segments'],
                            'after_segments'  => $fd['after_segments'],
                        ],
                    ];
                }
            }

            // 2. Blok yang dihapus sepenuhnya
            for ($p = $pairCount; $p < count($removedBlock); $p++) {
                $origItem = $removedBlock[$p];
                $snippet = $this->truncatePlainText($this->formatReadableString($origItem['clean_text']), 180);
                $beforeSegs = [['text' => $snippet, 'changed' => true]];

                $dedupScope = "{$origItem['unit_index']}:{$origItem['location']}";
                if ($this->isDuplicateChange($seenSignatures, $dedupScope, 'removed', $beforeSegs, [])) {
                    continue;
                }

                $results[] = [
                    'unit_index' => $origItem['unit_index'],
                    'change'     => [
                        'location'        => $origItem['location'],
                        'change_type'     => 'removed',
                        'change_label'    => 'Bagian Dihapus',
                        'before_segments' => $beforeSegs,
                        'after_segments'  => [],
                    ],
                ];
            }

            // 3. Blok baru yang ditambahkan
            for ($p = $pairCount; $p < count($addedBlock); $p++) {
                $upItem = $addedBlock[$p];
                $snippet = $this->truncatePlainText($this->formatReadableString($upItem['clean_text']), 180);
                $afterSegs = [['text' => $snippet, 'changed' => true]];

                $targetUnitIdx = $removedBlock !== []
                    ? $removedBlock[array_key_last($removedBlock)]['unit_index']
                    : $upItem['unit_index'];

                $dedupScope = "{$targetUnitIdx}:{$upItem['location']}";
                if ($this->isDuplicateChange($seenSignatures, $dedupScope, 'added', [], $afterSegs)) {
                    continue;
                }

                $results[] = [
                    'unit_index' => $targetUnitIdx,
                    'change'     => [
                        'location'        => $upItem['location'],
                        'change_type'     => 'added',
                        'change_label'    => 'Bagian Ditambahkan',
                        'before_segments' => [],
                        'after_segments'  => $afterSegs,
                    ],
                ];
            }

            if (count($results) >= 40) {
                break;
            }
        }

        return [
            'changes' => array_slice($results, 0, 40),
            'note'    => null,
        ];
    }

    /**
     * Periksa apakah unit media unggahan memiliki biner identik dengan unit media asli.
     *
     * @param array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string} $upMedia
     */
    private function matchesOriginalMediaUnit(DocumentUnit $origMedia, array $upMedia): bool
    {
        if (hash_equals((string) $origMedia->unit_hash, (string) $upMedia['unit_hash'])) {
            return true;
        }

        $upBinaryHash = trim((string) ($upMedia['unit_content'] ?? ''));
        if ($upBinaryHash === '') {
            return false;
        }

        $origBinaryHash = trim((string) ($origMedia->unit_content ?? ''));
        if ($origBinaryHash !== '' && hash_equals($origBinaryHash, $upBinaryHash)) {
            return true;
        }

        // Kompatibilitas mundur untuk dokumen yang ditandatangani sebelum unit_content media diisi
        $origBaseName = (string) preg_replace('/^Media:\s*/u', '', (string) $origMedia->unit_label);
        if ($origBaseName !== '') {
            $reconstructedHash = hash('sha256', "media:{$origMedia->unit_index}:{$origBaseName}:{$upBinaryHash}");
            if (hash_equals((string) $origMedia->unit_hash, $reconstructedHash)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Hasilkan hanya kalimat / potongan kata yang berubah beserta konteks singkat di sekitarnya
     * agar mudah dibaca manusia tanpa menumpuk teks yang tidak berubah.
     *
     * @return array{
     *   changes: array<int, array{
     *     location: string,
     *     change_type: 'modified'|'removed'|'added',
     *     change_label: string,
     *     before_segments: array<int, array{text: string, changed: bool}>,
     *     after_segments: array<int, array{text: string, changed: bool}>
     *   }>,
     *   note: string|null
     * }
     */
    private function computeStructuredChanges(string $originalText, string $uploadedText, string $unitType): array
    {
        $normOrig = str_replace(["\r\n", "\r"], "\n", $originalText);
        $normUp = str_replace(["\r\n", "\r"], "\n", $uploadedText);

        $origLines = $normOrig === '' ? [] : explode("\n", $normOrig);
        $upLines = $normUp === '' ? [] : explode("\n", $normUp);

        $n = count($origLines);
        $m = count($upLines);

        if ($n > self::MAX_DIFF_LINES_PER_UNIT || $m > self::MAX_DIFF_LINES_PER_UNIT) {
            return [
                'changes' => [],
                'note'    => "Perubahan terdeteksi pada isi teks bagian ini (asli: {$n} baris, unggahan: {$m} baris).",
            ];
        }

        // Matriks LCS antar-baris
        $dp = array_fill(0, $n + 1, array_fill(0, $m + 1, 0));
        for ($i = $n - 1; $i >= 0; $i--) {
            for ($j = $m - 1; $j >= 0; $j--) {
                if ($origLines[$i] === $upLines[$j]) {
                    $dp[$i][$j] = $dp[$i + 1][$j + 1] + 1;
                } else {
                    $dp[$i][$j] = max($dp[$i + 1][$j], $dp[$i][$j + 1]);
                }
            }
        }

        $rawOps = [];
        $i = 0;
        $j = 0;

        while ($i < $n && $j < $m) {
            if ($origLines[$i] === $upLines[$j]) {
                $rawOps[] = ['type' => 'context', 'text' => $origLines[$i], 'orig_line' => $i + 1, 'up_line' => $j + 1];
                $i++;
                $j++;
            } elseif ($dp[$i + 1][$j] >= $dp[$i][$j + 1]) {
                $rawOps[] = ['type' => 'removed', 'text' => $origLines[$i], 'orig_line' => $i + 1, 'up_line' => null];
                $i++;
            } else {
                $rawOps[] = ['type' => 'added', 'text' => $upLines[$j], 'orig_line' => null, 'up_line' => $j + 1];
                $j++;
            }
        }

        while ($i < $n) {
            $rawOps[] = ['type' => 'removed', 'text' => $origLines[$i], 'orig_line' => $i + 1, 'up_line' => null];
            $i++;
        }

        while ($j < $m) {
            $rawOps[] = ['type' => 'added', 'text' => $upLines[$j], 'orig_line' => null, 'up_line' => $j + 1];
            $j++;
        }

        $changes = [];
        $seenSignatures = [];
        $totalOps = count($rawOps);
        $cursor = 0;

        while ($cursor < $totalOps) {
            if ($rawOps[$cursor]['type'] === 'context') {
                $cursor++;
                continue;
            }

            $removedBlock = [];
            while ($cursor < $totalOps && $rawOps[$cursor]['type'] === 'removed') {
                $removedBlock[] = $rawOps[$cursor];
                $cursor++;
            }

            $addedBlock = [];
            while ($cursor < $totalOps && $rawOps[$cursor]['type'] === 'added') {
                $addedBlock[] = $rawOps[$cursor];
                $cursor++;
            }

            $pairCount = min(count($removedBlock), count($addedBlock));

            // 1. Pasangan baris yang dimodifikasi -> ambil HANYA kalimat / fragmen yang berubah
            for ($p = 0; $p < $pairCount; $p++) {
                $origParsed = $this->extractLineLocation($removedBlock[$p]['text'], $removedBlock[$p]['orig_line'], $unitType);
                $upParsed = $this->extractLineLocation($addedBlock[$p]['text'], $addedBlock[$p]['up_line'], $unitType);

                $location = $origParsed['location'] !== '' ? $origParsed['location'] : $upParsed['location'];

                $focusedDiffs = $this->extractChangedFragmentsOnly(
                    $origParsed['clean_text'],
                    $upParsed['clean_text']
                );

                foreach ($focusedDiffs as $fd) {
                    if ($this->isDuplicateChange($seenSignatures, $location, 'modified', $fd['before_segments'], $fd['after_segments'])) {
                        continue;
                    }

                    $changes[] = [
                        'location'        => $location,
                        'change_type'     => 'modified',
                        'change_label'    => 'Isi Diubah',
                        'before_segments' => $fd['before_segments'],
                        'after_segments'  => $fd['after_segments'],
                    ];
                }
            }

            // 2. Baris yang dihapus sepenuhnya
            for ($p = $pairCount; $p < count($removedBlock); $p++) {
                $origParsed = $this->extractLineLocation($removedBlock[$p]['text'], $removedBlock[$p]['orig_line'], $unitType);
                $snippet = $this->truncatePlainText($this->formatReadableString($origParsed['clean_text']), 180);
                $beforeSegs = [['text' => $snippet, 'changed' => true]];

                if ($this->isDuplicateChange($seenSignatures, $origParsed['location'], 'removed', $beforeSegs, [])) {
                    continue;
                }

                $changes[] = [
                    'location'        => $origParsed['location'],
                    'change_type'     => 'removed',
                    'change_label'    => 'Bagian Dihapus',
                    'before_segments' => $beforeSegs,
                    'after_segments'  => [],
                ];
            }

            // 3. Baris baru yang ditambahkan
            for ($p = $pairCount; $p < count($addedBlock); $p++) {
                $upParsed = $this->extractLineLocation($addedBlock[$p]['text'], $addedBlock[$p]['up_line'], $unitType);
                $snippet = $this->truncatePlainText($this->formatReadableString($upParsed['clean_text']), 180);
                $afterSegs = [['text' => $snippet, 'changed' => true]];

                if ($this->isDuplicateChange($seenSignatures, $upParsed['location'], 'added', [], $afterSegs)) {
                    continue;
                }

                $changes[] = [
                    'location'        => $upParsed['location'],
                    'change_type'     => 'added',
                    'change_label'    => 'Bagian Ditambahkan',
                    'before_segments' => [],
                    'after_segments'  => $afterSegs,
                ];
            }

            if (count($changes) >= 30) {
                break;
            }
        }

        return [
            'changes' => array_slice($changes, 0, 30),
            'note'    => null,
        ];
    }

    /**
     * Cegah duplikasi tampilan dari blok kompatibilitas ganda (<mc:Choice> & <mc:Fallback>)
     * pada Word Text Box dengan membandingkan lokasi, isi perubahan, dan 1 kata jangkar terdekat.
     *
     * @param array<string, array<int, array{lead: string, trail: string}>> $seenSignatures
     * @param array<int, array{text: string, changed: bool}> $beforeSegments
     * @param array<int, array{text: string, changed: bool}> $afterSegments
     */
    private function isDuplicateChange(
        array &$seenSignatures,
        string $location,
        string $changeType,
        array $beforeSegments,
        array $afterSegments
    ): bool {
        $beforeChanged = [];
        foreach ($beforeSegments as $seg) {
            if ($seg['changed'] && trim($seg['text']) !== '') {
                $beforeChanged[] = trim($seg['text']);
            }
        }

        $afterChanged = [];
        foreach ($afterSegments as $seg) {
            if ($seg['changed'] && trim($seg['text']) !== '') {
                $afterChanged[] = trim($seg['text']);
            }
        }

        $coreKey = $location . '|' . $changeType . '|' . implode('~', $beforeChanged) . '=>' . implode('~', $afterChanged);

        // Ambil 1 kata jangkar terdekat sebelum perubahan pertama dan sesudah perubahan terakhir
        $refSegments = $afterSegments !== [] ? $afterSegments : $beforeSegments;
        $firstChangedIdx = null;
        $lastChangedIdx = null;
        foreach ($refSegments as $idx => $seg) {
            if ($seg['changed']) {
                $firstChangedIdx ??= $idx;
                $lastChangedIdx = $idx;
            }
        }

        $leadAnchor = '';
        if ($firstChangedIdx !== null && $firstChangedIdx > 0) {
            $prevText = trim((string) preg_replace('/^…\s*|\s*…$/u', '', $refSegments[$firstChangedIdx - 1]['text']));
            if ($prevText !== '') {
                $tokens = preg_split('/\s+/u', $prevText, -1, PREG_SPLIT_NO_EMPTY);
                $leadAnchor = is_array($tokens) && $tokens !== [] ? (string) end($tokens) : '';
            }
        }

        $trailAnchor = '';
        if ($lastChangedIdx !== null && isset($refSegments[$lastChangedIdx + 1])) {
            $nextText = trim((string) preg_replace('/^…\s*|\s*…$/u', '', $refSegments[$lastChangedIdx + 1]['text']));
            if ($nextText !== '') {
                $tokens = preg_split('/\s+/u', $nextText, -1, PREG_SPLIT_NO_EMPTY);
                $trailAnchor = is_array($tokens) && $tokens !== [] ? $tokens[0] : '';
            }
        }

        foreach ($seenSignatures[$coreKey] ?? [] as $existing) {
            $leadMatches = $leadAnchor === $existing['lead'] || $leadAnchor === '' || $existing['lead'] === '';
            $trailMatches = $trailAnchor === $existing['trail'] || $trailAnchor === '' || $existing['trail'] === '';

            if ($leadMatches && $trailMatches) {
                return true;
            }
        }

        $seenSignatures[$coreKey][] = [
            'lead'  => $leadAnchor,
            'trail' => $trailAnchor,
        ];

        return false;
    }

    /**
     * Pisahkan paragraf menjadi kalimat jika terdiri dari banyak kalimat, lalu ambil HANYA
     * kalimat atau fragmen kata yang benar-benar berubah.
     *
     * @return array<int, array{
     *   before_segments: array<int, array{text: string, changed: bool}>,
     *   after_segments: array<int, array{text: string, changed: bool}>
     * }>
     */
    private function extractChangedFragmentsOnly(string $origText, string $upText): array
    {
        $hasGlued = $this->hasGluedTokens($origText) || $this->hasGluedTokens($upText);

        if (!$hasGlued && (mb_strlen($origText) > 140 || mb_strlen($upText) > 140)) {
            $origSentences = $this->splitIntoSentences($origText);
            $upSentences = $this->splitIntoSentences($upText);

            if (count($origSentences) > 1 || count($upSentences) > 1) {
                return $this->diffSentenceLists($origSentences, $upSentences);
            }
        }

        return $this->buildWordLevelDiffs($origText, $upText, $hasGlued);
    }

    /**
     * @param array<int, string> $origSentences
     * @param array<int, string> $upSentences
     * @return array<int, array{
     *   before_segments: array<int, array{text: string, changed: bool}>,
     *   after_segments: array<int, array{text: string, changed: bool}>
     * }>
     */
    private function diffSentenceLists(array $origSentences, array $upSentences): array
    {
        $n = count($origSentences);
        $m = count($upSentences);

        $dp = array_fill(0, $n + 1, array_fill(0, $m + 1, 0));
        for ($i = $n - 1; $i >= 0; $i--) {
            for ($j = $m - 1; $j >= 0; $j--) {
                if ($origSentences[$i] === $upSentences[$j]) {
                    $dp[$i][$j] = $dp[$i + 1][$j + 1] + 1;
                } else {
                    $dp[$i][$j] = max($dp[$i + 1][$j], $dp[$i][$j + 1]);
                }
            }
        }

        $ops = [];
        $i = 0;
        $j = 0;
        while ($i < $n && $j < $m) {
            if ($origSentences[$i] === $upSentences[$j]) {
                $ops[] = ['type' => 'equal', 'text' => $origSentences[$i]];
                $i++;
                $j++;
            } elseif ($dp[$i + 1][$j] >= $dp[$i][$j + 1]) {
                $ops[] = ['type' => 'removed', 'text' => $origSentences[$i]];
                $i++;
            } else {
                $ops[] = ['type' => 'added', 'text' => $upSentences[$j]];
                $j++;
            }
        }
        while ($i < $n) {
            $ops[] = ['type' => 'removed', 'text' => $origSentences[$i]];
            $i++;
        }
        while ($j < $m) {
            $ops[] = ['type' => 'added', 'text' => $upSentences[$j]];
            $j++;
        }

        $results = [];
        $total = count($ops);
        $idx = 0;

        while ($idx < $total) {
            if ($ops[$idx]['type'] === 'equal') {
                $idx++;
                continue;
            }

            $rem = [];
            while ($idx < $total && $ops[$idx]['type'] === 'removed') {
                $rem[] = $ops[$idx]['text'];
                $idx++;
            }

            $add = [];
            while ($idx < $total && $ops[$idx]['type'] === 'added') {
                $add[] = $ops[$idx]['text'];
                $idx++;
            }

            $pairs = min(count($rem), count($add));
            for ($p = 0; $p < $pairs; $p++) {
                array_push($results, ...$this->buildWordLevelDiffs($rem[$p], $add[$p], false));
            }
            for ($p = $pairs; $p < count($rem); $p++) {
                $results[] = [
                    'before_segments' => [['text' => $this->truncatePlainText($rem[$p], 180), 'changed' => true]],
                    'after_segments'  => [],
                ];
            }
            for ($p = $pairs; $p < count($add); $p++) {
                $results[] = [
                    'before_segments' => [],
                    'after_segments'  => [['text' => $this->truncatePlainText($add[$p], 180), 'changed' => true]],
                ];
            }
        }

        return $results;
    }

    /**
     * Pisahkan penanda koordinat seperti "[Tabel 1, Baris 16]" atau "R15:" dari teks konten.
     *
     * @return array{location: string, clean_text: string, has_tag: bool}
     */
    private function extractLineLocation(string $rawLine, ?int $lineNum, string $unitType): array
    {
        if (preg_match('/^\[(Paragraf \d+|Tabel \d+, Baris \d+)\]\s*(.*)$/u', $rawLine, $m)) {
            return [
                'location'   => $m[1],
                'clean_text' => $m[2],
                'has_tag'    => true,
            ];
        }

        if (preg_match('/^R(\d+):\s*(.*)$/u', $rawLine, $m)) {
            $prefix = $unitType === 'sheet' ? 'Baris Excel' : 'Baris';
            return [
                'location'   => "{$prefix} {$m[1]}",
                'clean_text' => $m[2],
                'has_tag'    => true,
            ];
        }

        $fallback = match ($unitType) {
            'page'  => $lineNum !== null ? "Baris Teks ke-{$lineNum}" : 'Isi Halaman',
            default => $lineNum !== null ? "Baris Konten ke-{$lineNum}" : 'Konten Utama',
        };

        return [
            'location'   => $fallback,
            'clean_text' => $rawLine,
            'has_tag'    => false,
        ];
    }

    /**
     * Sorot kata/angka spesifik yang berbeda di antara dua kalimat/baris,
     * dengan membuang teks panjang yang identik di kiri, tengah, maupun kanan.
     *
     * @return array<int, array{
     *   before_segments: array<int, array{text: string, changed: bool}>,
     *   after_segments: array<int, array{text: string, changed: bool}>
     * }>
     */
    private function buildWordLevelDiffs(string $origText, string $upText, bool $hasGluedTokens): array
    {
        if ($hasGluedTokens) {
            $origTokens = $this->tokenizeReadableChunks($origText);
            $upTokens = $this->tokenizeReadableChunks($upText);
            $joiner = ' ';
        } else {
            $origTokens = $this->tokenizeWithDelimiters($origText);
            $upTokens = $this->tokenizeWithDelimiters($upText);
            $joiner = '';
        }

        $prefixCount = 0;
        $maxPrefix = min(count($origTokens), count($upTokens));
        while ($prefixCount < $maxPrefix && $origTokens[$prefixCount] === $upTokens[$prefixCount]) {
            $prefixCount++;
        }

        $origEnd = count($origTokens) - 1;
        $upEnd = count($upTokens) - 1;
        $suffixTokens = [];
        while ($origEnd >= $prefixCount && $upEnd >= $prefixCount && $origTokens[$origEnd] === $upTokens[$upEnd]) {
            array_unshift($suffixTokens, $origTokens[$origEnd]);
            $origEnd--;
            $upEnd--;
        }

        $prefixSlice = array_slice($origTokens, 0, $prefixCount);
        $origMid = array_slice($origTokens, $prefixCount, max(0, $origEnd - $prefixCount + 1));
        $upMid = array_slice($upTokens, $prefixCount, max(0, $upEnd - $prefixCount + 1));

        $midLength = mb_strlen(implode($joiner, $origMid)) + mb_strlen(implode($joiner, $upMid));
        if (count($origMid) > 3 || count($upMid) > 3 || $midLength > 35) {
            return $this->splitLongLineIntoFocusedHunks($prefixSlice, $origMid, $upMid, $suffixTokens, $joiner);
        }

        if ($origMid === [] && $upMid !== [] && $prefixSlice !== []) {
            $anchor = array_pop($prefixSlice);
            $prefixCount = max(0, $prefixCount - 1);
            $origMid = [$anchor];
            array_unshift($upMid, $anchor);
        }

        $contextWindow = $hasGluedTokens ? 4 : 8;
        $beforeCtxTokens = array_slice($prefixSlice, -$contextWindow);
        $afterCtxTokens = array_slice($suffixTokens, 0, $contextWindow);

        $beforePrefix = ($prefixCount > $contextWindow ? '… ' : '') . implode($joiner, $beforeCtxTokens);
        $afterSuffix = implode($joiner, $afterCtxTokens) . (count($suffixTokens) > $contextWindow ? ' …' : '');

        $origChangedStr = implode($joiner, $origMid);
        $upChangedStr = implode($joiner, $upMid);

        if ($joiner === ' ') {
            if ($beforePrefix !== '' && ($origChangedStr !== '' || $upChangedStr !== '')) {
                $beforePrefix .= ' ';
            }
            if ($afterSuffix !== '' && ($origChangedStr !== '' || $upChangedStr !== '')) {
                $afterSuffix = ' ' . $afterSuffix;
            }
        }

        return [
            [
                'before_segments' => $this->packSegments($beforePrefix, $origChangedStr, $afterSuffix),
                'after_segments'  => $this->packSegments($beforePrefix, $upChangedStr, $afterSuffix),
            ],
        ];
    }

    /**
     * @param array<int, string> $prefixSlice
     * @param array<int, string> $origMid
     * @param array<int, string> $upMid
     * @param array<int, string> $suffixSlice
     * @return array<int, array{
     *   before_segments: array<int, array{text: string, changed: bool}>,
     *   after_segments: array<int, array{text: string, changed: bool}>
     * }>
     */
    private function splitLongLineIntoFocusedHunks(
        array $prefixSlice,
        array $origMid,
        array $upMid,
        array $suffixSlice,
        string $joiner
    ): array {
        $n = count($origMid);
        $m = count($upMid);

        if ($n * $m > 220000) {
            $results = [];
            $step = 160;
            $maxLen = max($n, $m);
            for ($offset = 0; $offset < $maxLen; $offset += $step) {
                $subOrig = array_slice($origMid, $offset, $step);
                $subUp = array_slice($upMid, $offset, $step);
                if ($subOrig === $subUp) {
                    continue;
                }
                $subPrefix = $offset === 0 ? $prefixSlice : array_slice($origMid, max(0, $offset - 4), 4);
                $subSuffix = ($offset + $step >= $maxLen) ? $suffixSlice : array_slice($origMid, $offset + $step, 4);
                array_push($results, ...$this->splitLongLineIntoFocusedHunks($subPrefix, $subOrig, $subUp, $subSuffix, $joiner));
                if (count($results) >= 12) {
                    break;
                }
            }
            return $results;
        }

        $dp = array_fill(0, $n + 1, array_fill(0, $m + 1, 0));
        for ($i = $n - 1; $i >= 0; $i--) {
            for ($j = $m - 1; $j >= 0; $j--) {
                if ($origMid[$i] === $upMid[$j]) {
                    $dp[$i][$j] = $dp[$i + 1][$j + 1] + 1;
                } else {
                    $dp[$i][$j] = max($dp[$i + 1][$j], $dp[$i][$j + 1]);
                }
            }
        }

        $ctxRadius = $joiner === ' ' ? 4 : 6;
        $mergeGap = $joiner === ' ' ? 2 : 3;

        $ops = [];
        $headCtx = array_slice($prefixSlice, -$ctxRadius);
        foreach ($headCtx as $tok) {
            $ops[] = ['type' => 'equal', 'tok' => $tok];
        }

        $i = 0;
        $j = 0;
        while ($i < $n && $j < $m) {
            if ($origMid[$i] === $upMid[$j]) {
                $ops[] = ['type' => 'equal', 'tok' => $origMid[$i]];
                $i++;
                $j++;
            } elseif ($dp[$i + 1][$j] >= $dp[$i][$j + 1]) {
                $ops[] = ['type' => 'removed', 'tok' => $origMid[$i]];
                $i++;
            } else {
                $ops[] = ['type' => 'added', 'tok' => $upMid[$j]];
                $j++;
            }
        }
        while ($i < $n) {
            $ops[] = ['type' => 'removed', 'tok' => $origMid[$i]];
            $i++;
        }
        while ($j < $m) {
            $ops[] = ['type' => 'added', 'tok' => $upMid[$j]];
            $j++;
        }

        $tailCtx = array_slice($suffixSlice, 0, $ctxRadius);
        foreach ($tailCtx as $tok) {
            $ops[] = ['type' => 'equal', 'tok' => $tok];
        }

        $results = [];
        $totalOps = count($ops);
        $idx = 0;

        while ($idx < $totalOps) {
            if ($ops[$idx]['type'] === 'equal') {
                $idx++;
                continue;
            }

            $start = max(0, $idx - $ctxRadius);
            $end = $idx;
            while ($end < $totalOps) {
                if ($ops[$end]['type'] !== 'equal') {
                    $end++;
                    continue;
                }
                $lookAhead = $end;
                while ($lookAhead < $totalOps && $ops[$lookAhead]['type'] === 'equal' && ($lookAhead - $end) <= $mergeGap) {
                    $lookAhead++;
                }
                if ($lookAhead < $totalOps && $ops[$lookAhead]['type'] !== 'equal') {
                    $end = $lookAhead;
                } else {
                    break;
                }
            }
            $contextEnd = min($totalOps - 1, $end + $ctxRadius - 1);

            $hasRemoved = false;
            for ($k = $start; $k <= $contextEnd; $k++) {
                if ($ops[$k]['type'] === 'removed') {
                    $hasRemoved = true;
                    break;
                }
            }
            $anchorIndex = null;
            if (!$hasRemoved) {
                for ($back = $idx - 1; $back >= $start; $back--) {
                    if ($ops[$back]['type'] === 'equal' && trim($ops[$back]['tok']) !== '') {
                        $anchorIndex = $back;
                        break;
                    }
                }
            }

            $beforeSegs = [];
            $afterSegs = [];

            if ($start > 0) {
                $beforeSegs[] = ['text' => '… ', 'changed' => false];
                $afterSegs[] = ['text' => '… ', 'changed' => false];
            }

            for ($k = $start; $k <= $contextEnd; $k++) {
                $piece = $ops[$k]['tok'] . ($k < $contextEnd ? $joiner : '');
                if ($k === $anchorIndex) {
                    $beforeSegs[] = ['text' => $piece, 'changed' => true];
                    $afterSegs[] = ['text' => $piece, 'changed' => true];
                } elseif ($ops[$k]['type'] === 'equal') {
                    $beforeSegs[] = ['text' => $piece, 'changed' => false];
                    $afterSegs[] = ['text' => $piece, 'changed' => false];
                } elseif ($ops[$k]['type'] === 'removed') {
                    $beforeSegs[] = ['text' => $piece, 'changed' => true];
                } else {
                    $afterSegs[] = ['text' => $piece, 'changed' => true];
                }
            }

            if ($contextEnd < $totalOps - 1) {
                $beforeSegs[] = ['text' => ' …', 'changed' => false];
                $afterSegs[] = ['text' => ' …', 'changed' => false];
            }

            $results[] = [
                'before_segments' => $this->mergeAdjacentSegments($beforeSegs),
                'after_segments'  => $this->mergeAdjacentSegments($afterSegs),
            ];

            $idx = $contextEnd + 1;
            if (count($results) >= 12) {
                break;
            }
        }

        return $results;
    }

    /**
     * Deteksi apakah teks memiliki gabungan kata/angka panjang tanpa spasi (mis. "DAY10AugMon09.0018.00").
     */
    private function hasGluedTokens(string $text): bool
    {
        return preg_match('/\S{22,}/u', $text) === 1;
    }

    private function formatReadableString(string $text): string
    {
        if (!$this->hasGluedTokens($text)) {
            return $text;
        }
        return implode(' ', $this->tokenizeReadableChunks($text));
    }

    /**
     * @return array<int, string>
     */
    private function splitIntoSentences(string $text): array
    {
        $parts = preg_split('/(?<=[.!?])\s+(?=\p{Lu}|\p{N}|["“(])/u', trim($text), -1, PREG_SPLIT_NO_EMPTY);
        return is_array($parts) && $parts !== [] ? $parts : [$text];
    }

    /**
     * @return array<int, string>
     */
    private function tokenizeWithDelimiters(string $text): array
    {
        $parts = preg_split('/(\s+|\|)/u', $text, -1, PREG_SPLIT_DELIM_CAPTURE | PREG_SPLIT_NO_EMPTY);
        return is_array($parts) ? $parts : [$text];
    }

    /**
     * Pecah teks rapat tanpa spasi menjadi token kata, tanggal, jam, dan tanda baca yang terbaca manusia.
     *
     * @return array<int, string>
     */
    private function tokenizeReadableChunks(string $text): array
    {
        $parts = preg_split(
            '/\s+|(?<=\p{Ll})(?=\p{Lu})|(?<=\p{L})(?=\p{N})|(?<=\p{N})(?=\p{L})|(?<=\.\d{2})(?=\d)|(?<=\p{L}|\p{N})(?=\.{2,})|(?<=\.\.)(?=\p{L}|\p{N})/u',
            trim($text),
            -1,
            PREG_SPLIT_NO_EMPTY
        );

        return is_array($parts) ? $parts : [];
    }

    /**
     * @return array<int, array{text: string, changed: bool}>
     */
    private function packSegments(string $prefix, string $changed, string $suffix): array
    {
        $segments = [];
        if ($prefix !== '') {
            $segments[] = ['text' => $prefix, 'changed' => false];
        }
        if ($changed !== '') {
            $segments[] = ['text' => $changed, 'changed' => true];
        }
        if ($suffix !== '') {
            $segments[] = ['text' => $suffix, 'changed' => false];
        }

        return $this->mergeAdjacentSegments($segments);
    }

    /**
     * @param array<int, array{text: string, changed: bool}> $segments
     * @return array<int, array{text: string, changed: bool}>
     */
    private function mergeAdjacentSegments(array $segments): array
    {
        $merged = [];
        foreach ($segments as $seg) {
            if ($seg['text'] === '') {
                continue;
            }
            $lastIdx = count($merged) - 1;
            if ($lastIdx >= 0 && $merged[$lastIdx]['changed'] === $seg['changed']) {
                $merged[$lastIdx]['text'] .= $seg['text'];
            } else {
                $merged[] = $seg;
            }
        }

        return $merged;
    }

    private function truncatePlainText(string $text, int $maxChars): string
    {
        if (mb_strlen($text) <= $maxChars) {
            return $text;
        }
        return mb_substr($text, 0, $maxChars) . '…';
    }
}