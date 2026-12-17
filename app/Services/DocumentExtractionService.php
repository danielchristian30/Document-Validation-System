<?php

namespace App\Services;

use DOMDocument;
use DOMElement;
use DOMXPath;
use Normalizer;
use RuntimeException;
use Smalot\PdfParser\Document as PdfDocument;
use Smalot\PdfParser\Element;
use Smalot\PdfParser\Header as PdfHeader;
use Smalot\PdfParser\Page as PdfPage;
use Smalot\PdfParser\Parser as PdfParser;
use Smalot\PdfParser\PDFObject;
use Throwable;
use ZipArchive;

class DocumentExtractionService
{
    private const CSV_ROWS_PER_CHUNK = 100;

    // Guardrail batas sumber daya untuk lingkungan production
    private const MAX_FILE_SIZE_BYTES = 104_857_600;          // 100 MB
    private const MAX_PDF_PAGES = 500;
    private const MAX_XLSX_SHEETS = 100;
    private const MAX_CSV_ROWS = 250_000;
    private const MAX_ZIP_ENTRIES = 2_000;
    private const MAX_XML_UNCOMPRESSED_BYTES = 52_428_800;    // 50 MB per file XML
    private const MAX_MEDIA_ENTRY_BYTES = 52_428_800;         // 50 MB per media tertanam
    private const MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES = 262_144_000; // 250 MB total ekstraksi arsip
    private const MAX_ZIP_COMPRESSION_RATIO = 100;

    /**
     * Cache instance PdfDocument yang sudah di-parse dalam satu siklus request
     * agar tidak mem-parse berkas yang sama dua kali (extractAndHash + inspectPdfVisualIndicators).
     *
     * @var array<string, PdfDocument>
     */
    private array $parsedPdfCache = [];

    /**
     * Bersihkan cache parser dalam memori setelah siklus verifikasi selesai
     * (aman untuk PHP-FPM, Queue Worker, maupun Laravel Octane).
     */
    public function flushCache(): void
    {
        $this->parsedPdfCache = [];
    }

    /**
     * Ekstrak unit konten & media dokumen lalu hitung Canonical Content Root Hash (SHA-256).
     * Bersifat pure & idempotent (tidak memodifikasi berkas sumber).
     *
     * @return array{
     *   file_hash: string,
     *   units: array<int, array{
     *     unit_index: int,
     *     unit_type: string,
     *     unit_label: string,
     *     unit_hash: string,
     *     unit_content: string
     *   }>
     * }
     */
    public function extractAndHash(string $absolutePath, string $extension): array
    {
        $ext = strtolower(trim($extension));
        $this->validateSourceFile($absolutePath, $ext);

        $units = match ($ext) {
            'pdf'   => $this->extractPdfUnits($absolutePath),
            'docx'  => $this->extractDocxUnits($absolutePath),
            'xlsx'  => $this->extractXlsxUnits($absolutePath),
            'csv'   => $this->extractCsvUnits($absolutePath),
            default => throw new RuntimeException("Format berkas .{$ext} tidak didukung."),
        };

        if ($units === []) {
            throw new RuntimeException('Tidak ada unit konten yang dapat diekstrak dari berkas.');
        }

        $rootMaterial = implode("\n", array_map(
            static fn (array $unit): string => "{$unit['unit_index']}:{$unit['unit_type']}:{$unit['unit_hash']}",
            $units
        ));

        return [
            'file_hash' => hash('sha256', $rootMaterial),
            'units'     => $units,
        ];
    }

    /**
     * Inspeksi indikator manipulasi visual/struktural pada berkas PDF yang diunggah
     * untuk menghasilkan penjelasan yang jelas dan mudah dipahami manusia.
     *
     * @return array{
     *   total_pages: int,
     *   page_notes: array<int, string>,
     *   raw_file_note: string|null
     * }
     */
    public function inspectPdfVisualIndicators(string $absolutePath): array
    {
        $result = [
            'total_pages'   => 0,
            'page_notes'    => [],
            'raw_file_note' => null,
        ];

        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            return $result;
        }

        try {
            $pdf = $this->parsePdfCached($absolutePath);
            $pages = $pdf->getPages();
            $result['total_pages'] = count($pages);

            $allAnnotDescriptions = [];

            foreach ($pages as $idx => $page) {
                $pageNumber = $idx + 1;
                $indicators = [];

                $annotLabels = $this->describePdfPageAnnotations($page);
                if ($annotLabels !== []) {
                    $joinedAnnots = implode(', ', $annotLabels);
                    $indicators[] = "penambahan/perubahan anotasi visual ({$joinedAnnots})";
                    foreach ($annotLabels as $lbl) {
                        $allAnnotDescriptions[$lbl] = true;
                    }
                }

                $geometryLabels = $this->describePdfPageGeometryFlags($page);
                if ($geometryLabels !== []) {
                    $indicators[] = implode(' dan ', $geometryLabels);
                }

                if ($indicators !== []) {
                    $result['page_notes'][$pageNumber] =
                        'Terdeteksi ' . implode(' serta ', $indicators) . ' pada halaman ini.';
                } else {
                    $result['page_notes'][$pageNumber] =
                        'Isi teks pada halaman ini tetap sama, tetapi terdeteksi perubahan pada lapisan grafis/vektor visual halaman (seperti coretan yang di-flatten, kotak penutup teks/whiteout, atau perubahan tata letak objek non-teks).';
                }
            }

            if ($allAnnotDescriptions !== []) {
                $summaryAnnots = implode(', ', array_keys($allAnnotDescriptions));
                $result['raw_file_note'] =
                    "Berkas PDF hasil pindaian (scan) telah mengalami perubahan biner (terdeteksi elemen anotasi/coretan visual berupa: {$summaryAnnots}). Perbandingan teks baris-per-baris tidak tersedia untuk dokumen hasil scan.";
            }
        } catch (Throwable) {
            // Abaikan error inspeksi sekunder agar laporan utama tetap berjalan
        }

        return $result;
    }

    /**
     * Validasi awal berkas sumber (keberadaan, ukuran maksimum, magic bytes, dan MIME).
     */
    private function validateSourceFile(string $absolutePath, string $ext): void
    {
        if (!in_array($ext, ['pdf', 'docx', 'xlsx', 'csv'], true)) {
            throw new RuntimeException("Format berkas .{$ext} tidak didukung.");
        }

        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            throw new RuntimeException('Berkas dokumen tidak ditemukan atau tidak dapat dibaca.');
        }

        $fileSize = @filesize($absolutePath);
        if ($fileSize === false || $fileSize <= 0) {
            throw new RuntimeException('Berkas dokumen kosong atau tidak dapat dibaca.');
        }

        if ($fileSize > self::MAX_FILE_SIZE_BYTES) {
            $maxMb = (int) (self::MAX_FILE_SIZE_BYTES / 1_048_576);
            throw new RuntimeException("Ukuran berkas melebihi batas maksimum sistem ({$maxMb} MB).");
        }

        $handle = @fopen($absolutePath, 'rb');
        if ($handle === false) {
            throw new RuntimeException('Berkas dokumen tidak dapat dibuka.');
        }

        try {
            $magic = (string) fread($handle, 64);
        } finally {
            fclose($handle);
        }

        if ($magic === '') {
            throw new RuntimeException('Berkas dokumen kosong dan tidak memiliki konten.');
        }

        if ($ext === 'pdf') {
            if (!str_starts_with(ltrim($magic), '%PDF-')) {
                throw new RuntimeException('Berkas bukan dokumen PDF yang valid.');
            }
        } elseif ($ext === 'docx' || $ext === 'xlsx') {
            $isZipHeader = str_starts_with($magic, "PK\x03\x04")
                || str_starts_with($magic, "PK\x05\x06")
                || str_starts_with($magic, "PK\x07\x08");
            if (!$isZipHeader) {
                $label = strtoupper($ext);
                throw new RuntimeException("Berkas {$label} (.{$ext}) rusak atau bukan arsip Office yang valid.");
            }
        } elseif ($ext === 'csv') {
            $hasUtf16Bom = str_starts_with($magic, "\xFF\xFE") || str_starts_with($magic, "\xFE\xFF");
            if (!$hasUtf16Bom && str_contains($magic, "\x00")) {
                throw new RuntimeException('Berkas CSV tidak valid atau berisi data biner.');
            }
        }

        if (function_exists('finfo_open')) {
            $finfo = @finfo_open(FILEINFO_MIME_TYPE);
            if ($finfo !== false) {
                try {
                    $detectedMime = (string) @finfo_file($finfo, $absolutePath);
                    if ($detectedMime !== '') {
                        $this->assertCompatibleMimeType($ext, $detectedMime);
                    }
                } finally {
                    @finfo_close($finfo);
                }
            }
        }
    }

    /**
     * Tolak berkas yang jelas-jelas memiliki tipe MIME berbahaya/tidak sesuai ekstensi
     * tanpa memblokir variasi MIME valid dari berbagai sistem operasi.
     */
    private function assertCompatibleMimeType(string $ext, string $mime): void
    {
        $mimeLower = strtolower(trim($mime));

        $allowed = match ($ext) {
            'pdf' => [
                'application/pdf',
                'application/x-pdf',
                'application/acrobat',
                'applications/vnd.pdf',
                'text/pdf',
                'text/x-pdf',
                'application/octet-stream',
            ],
            'docx' => [
                'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                'application/zip',
                'application/x-zip',
                'application/x-zip-compressed',
                'application/octet-stream',
            ],
            'xlsx' => [
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                'application/zip',
                'application/x-zip',
                'application/x-zip-compressed',
                'application/octet-stream',
            ],
            'csv' => [
                'text/csv',
                'text/plain',
                'text/tab-separated-values',
                'application/csv',
                'application/x-csv',
                'text/x-csv',
                'text/comma-separated-values',
                'application/vnd.ms-excel',
                'application/octet-stream',
            ],
            default => [],
        };

        if ($allowed !== [] && !in_array($mimeLower, $allowed, true)) {
            throw new RuntimeException("Tipe konten berkas ({$mimeLower}) tidak sesuai dengan format .{$ext}.");
        }
    }

    /**
     * Parse PDF dengan in-memory request cache berdasarkan path, mtime, dan ukuran berkas.
     */
    private function parsePdfCached(string $absolutePath): PdfDocument
    {
        $realPath = realpath($absolutePath) ?: $absolutePath;
        $mtime = @filemtime($absolutePath) ?: 0;
        $size = @filesize($absolutePath) ?: 0;
        $cacheKey = "{$realPath}:{$mtime}:{$size}";

        if (isset($this->parsedPdfCache[$cacheKey])) {
            return $this->parsedPdfCache[$cacheKey];
        }

        if (count($this->parsedPdfCache) >= 2) {
            $this->parsedPdfCache = [];
        }

        $parser = new PdfParser();
        $pdf = $parser->parseFile($absolutePath);
        $this->parsedPdfCache[$cacheKey] = $pdf;

        return $pdf;
    }

    /**
     * Ekstraksi PDF:
     * - Jika terdeteksi sebagai PDF hasil scan/foto (dengan atau tanpa lapisan teks OCR),
     *   arahkan seluruhnya ke full-file binary hash ('raw_file') agar anti-manipulasi visual.
     * - Jika PDF digital asli, ekstrak teks per halaman ('page') + sidik jari visual/struktural halaman
     *   (content stream kanonik, anotasi visual non-link, Form XObject/ExtGState, CropBox/Rotate)
     *   + kunci objek gambar ('media').
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractPdfUnits(string $absolutePath): array
    {
        try {
            $pdf = $this->parsePdfCached($absolutePath);
            $pages = $pdf->getPages();
        } catch (Throwable $e) {
            $msg = strtolower($e->getMessage());
            if (str_contains($msg, 'secured') || str_contains($msg, 'encrypt') || str_contains($msg, 'password')) {
                throw new RuntimeException('Berkas PDF terproteksi kata sandi tidak dapat diproses.');
            }
            throw new RuntimeException('Berkas PDF rusak atau tidak dapat dibaca oleh parser.');
        }

        $pageCount = count($pages);
        if ($pageCount > self::MAX_PDF_PAGES) {
            throw new RuntimeException('Jumlah halaman PDF melebihi batas maksimum (' . self::MAX_PDF_PAGES . ' halaman).');
        }

        $pageUnits = [];
        $totalTextLength = 0;
        $nodeMemo = [];

        foreach ($pages as $idx => $page) {
            $pageNumber = $idx + 1;
            $normalizedText = $this->normalizeText((string) $page->getText());
            $totalTextLength += mb_strlen(preg_replace('/\s+/u', '', $normalizedText) ?? '');
            $visualFingerprint = $this->buildPdfPageVisualFingerprint($page, $nodeMemo);

            $pageUnits[] = [
                'unit_index'   => $pageNumber,
                'unit_type'    => 'page',
                'unit_label'   => "Halaman {$pageNumber}",
                'unit_hash'    => hash('sha256', "pdf-page:{$pageNumber}:{$normalizedText}:{$visualFingerprint}"),
                'unit_content' => $normalizedText,
            ];
        }

        $imageObjects = $pdf->getObjectsByType('XObject', 'Image');

        if ($this->isScannedPdf($pages, $imageObjects, $totalTextLength)) {
            $rawBytes = (string) file_get_contents($absolutePath);
            $cleanPdfBytes = $this->stripTrailingSivaldenMeta($rawBytes);
            unset($rawBytes);

            if ($cleanPdfBytes === '') {
                throw new RuntimeException('Berkas PDF kosong dan tidak dapat diproses.');
            }

            return [
                [
                    'unit_index'   => 1,
                    'unit_type'    => 'raw_file',
                    'unit_label'   => 'Berkas PDF Utuh (Non-Teks / Scan)',
                    'unit_hash'    => hash('sha256', $cleanPdfBytes),
                    'unit_content' => '',
                ],
            ];
        }

        $units = $pageUnits;
        $nextUnitIndex = count($units) + 1;

        // Kunci objek gambar tertanam secara streaming (urutkan key dulu agar tidak menumpuk bitmap di RAM)
        if ($imageObjects !== []) {
            $sortedImageObjects = [];
            foreach ($imageObjects as $objId => $imageObj) {
                if ($imageObj instanceof PDFObject) {
                    $sortedImageObjects[(string) $objId] = $imageObj;
                }
            }

            ksort($sortedImageObjects, SORT_NATURAL);

            $mediaNumber = 1;
            foreach ($sortedImageObjects as $imageObj) {
                $binary = (string) $imageObj->getContent();
                if ($binary === '') {
                    continue;
                }

                $binarySha256 = hash('sha256', $binary);
                unset($binary);

                $units[] = [
                    'unit_index'   => $nextUnitIndex,
                    'unit_type'    => 'media',
                    'unit_label'   => "Media PDF #{$mediaNumber}",
                    'unit_hash'    => hash('sha256', "pdf-media:{$nextUnitIndex}:{$binarySha256}"),
                    'unit_content' => $binarySha256,
                ];
                $nextUnitIndex++;
                $mediaNumber++;
            }
        }

        return $units;
    }

    /**
     * Bangun sidik jari visual & struktural deterministik untuk satu halaman PDF digital.
     *
     * @param array<int, string> $nodeMemo
     */
    private function buildPdfPageVisualFingerprint(PdfPage $page, array &$nodeMemo): string
    {
        // 1. Canonical content stream
        $canonicalStream = $this->normalizePdfContentStream((string) $page->getContent());
        $streamHash = hash('sha256', $canonicalStream);

        // 2. Properti geometri halaman resolved
        $rawDetails = $page->getDetails();
        $geometry = [];
        foreach (['MediaBox', 'CropBox', 'BleedBox', 'TrimBox', 'ArtBox', 'Rotate'] as $geoKey) {
            if (array_key_exists($geoKey, $rawDetails)) {
                $geometry[$geoKey] = $rawDetails[$geoKey];
            }
        }
        $geometryHash = hash('sha256', (string) json_encode($geometry, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

        // 3. Elemen visual di dalam dictionary halaman (/Annots non-link & visual /Resources)
        $activeAncestors = [];
        $visualAnnotsSnapshot = $this->serializeVisualAnnotationsForFingerprint($page, $activeAncestors, $nodeMemo);
        $visualResourcesSnapshot = $this->serializeVisualResourcesForFingerprint($page, $activeAncestors, $nodeMemo);
        $visualObjectsHash = hash('sha256', "annots:{$visualAnnotsSnapshot}|resources:{$visualResourcesSnapshot}");

        return "{$streamHash}:{$geometryHash}:{$visualObjectsHash}";
    }

    /**
     * Normalisasi operator pada PDF content stream di luar literal string (...) dan hex string <...>
     * menggunakan PCRE native C tanpa callback per-token untuk performa tinggi.
     */
    private function normalizePdfContentStream(string $rawStream): string
    {
        if ($rawStream === '') {
            return '';
        }

        $parts = @preg_split(
            '~(\((?:\\\\.|[^\\\\()]|(?1))*\)|<<|>>|<[0-9A-Fa-f\s]*>)~',
            $rawStream,
            -1,
            PREG_SPLIT_DELIM_CAPTURE
        );

        if ($parts === false) {
            return trim((string) (preg_replace('/\s+/', ' ', $rawStream) ?? $rawStream));
        }

        $patterns = [
            '/\s+/',
            '/(?<=\d)\.0+(?=\D|$)/',
            '/(\.\d*?[1-9])0+(?=\D|$)/',
            '/-0(?=\D|$)/',
        ];
        $replacements = [
            ' ',
            '',
            '$1',
            '0',
        ];

        $count = count($parts);
        for ($i = 0; $i < $count; $i += 2) {
            if ($parts[$i] !== '') {
                $parts[$i] = (string) preg_replace($patterns, $replacements, $parts[$i]);
            }
        }

        return trim(implode('', $parts));
    }

    /**
     * Serialisasi hanya anotasi yang memiliki dampak visual pada halaman PDF
     * (mengabaikan hyperlink TOC/URL standar bertipe /Link tanpa custom /AP).
     *
     * @param array<int, bool> $activeAncestors
     * @param array<int, string> $nodeMemo
     */
    private function serializeVisualAnnotationsForFingerprint(PdfPage $page, array &$activeAncestors, array &$nodeMemo): string
    {
        $header = $page->getHeader();
        if (!$header->has('Annots')) {
            return 'none';
        }

        $items = $this->extractPdfAnnotationItems($header->get('Annots'));
        if ($items === []) {
            return 'none';
        }

        $serializedAnnots = [];
        foreach ($items as $item) {
            $annotHeader = $this->unwrapPdfHeader($item);
            if (!$annotHeader instanceof PdfHeader) {
                continue;
            }

            $subtype = $annotHeader->has('Subtype')
                ? trim((string) $annotHeader->get('Subtype')->getContent(), "/ \t\n\r")
                : 'Unknown';

            if ($subtype === 'Link' && !$annotHeader->has('AP')) {
                continue;
            }

            $serializedAnnots[] = $this->serializePdfNodeForFingerprint($annotHeader, $activeAncestors, $nodeMemo, 0);
        }

        if ($serializedAnnots === []) {
            return 'none';
        }

        sort($serializedAnnots, SORT_STRING);

        return '[' . implode(',', $serializedAnnots) . ']';
    }

    /**
     * Serialisasi hanya resource grafis visual pada halaman (/XObject, /ExtGState, /Shading, /Pattern).
     *
     * @param array<int, bool> $activeAncestors
     * @param array<int, string> $nodeMemo
     */
    private function serializeVisualResourcesForFingerprint(PdfPage $page, array &$activeAncestors, array &$nodeMemo): string
    {
        $header = $page->getHeader();
        if (!$header->has('Resources')) {
            return 'none';
        }

        $resourcesHeader = $this->unwrapPdfHeader($header->get('Resources'));
        if (!$resourcesHeader instanceof PdfHeader) {
            return 'none';
        }

        $parts = [];
        foreach (['ExtGState', 'Pattern', 'Shading', 'XObject'] as $resKey) {
            if (!$resourcesHeader->has($resKey)) {
                continue;
            }
            $val = $resourcesHeader->get($resKey);
            $parts[] = $resKey . '=' . $this->serializePdfNodeForFingerprint($val, $activeAncestors, $nodeMemo, 0);
        }

        return $parts === [] ? 'none' : '{' . implode(';', $parts) . '}';
    }

    /**
     * @return array<int, mixed>
     */
    private function extractPdfAnnotationItems(mixed $annotsElement): array
    {
        if ($annotsElement instanceof PDFObject) {
            $header = $annotsElement->getHeader();
            if ($header->getElements() !== []) {
                return [$annotsElement];
            }
        }

        if ($annotsElement instanceof Element) {
            $raw = $annotsElement->getContent();
            return is_array($raw) ? $raw : [$annotsElement];
        }

        return is_array($annotsElement) ? $annotsElement : [$annotsElement];
    }

    private function unwrapPdfHeader(mixed $node): ?PdfHeader
    {
        if ($node instanceof PdfHeader) {
            return $node;
        }
        if ($node instanceof PDFObject) {
            return $node->getHeader();
        }
        if ($node instanceof Element) {
            $content = $node->getContent();
            if ($content instanceof PdfHeader) {
                return $content;
            }
            if ($content instanceof PDFObject) {
                return $content->getHeader();
            }
        }

        return null;
    }

    /**
     * Serialisasi deterministik elemen PDF dengan memoization untuk objek bersama antarhalaman
     * serta tumpukan leluhur ($activeAncestors) untuk mencegah siklus tak terbatas.
     *
     * @param array<int, bool> $activeAncestors
     * @param array<int, string> $nodeMemo
     */
    private function serializePdfNodeForFingerprint(mixed $node, array &$activeAncestors, array &$nodeMemo, int $depth): string
    {
        if ($depth > 8) {
            return '@max-depth';
        }

        if ($node === null) {
            return 'null';
        }

        if (is_bool($node)) {
            return $node ? 'true' : 'false';
        }

        if (is_scalar($node)) {
            return (string) $node;
        }

        if (is_array($node)) {
            $keys = array_keys($node);
            sort($keys, SORT_STRING);
            $parts = [];
            foreach ($keys as $k) {
                $kStr = (string) $k;
                if ($kStr === 'Parent' || $kStr === 'Kids' || $kStr === 'Thumb' || $kStr === 'P') {
                    continue;
                }
                $parts[] = $kStr . '=' . $this->serializePdfNodeForFingerprint($node[$k], $activeAncestors, $nodeMemo, $depth + 1);
            }
            return '{' . implode(';', $parts) . '}';
        }

        if ($node instanceof PDFObject) {
            $objId = spl_object_id($node);
            if (isset($activeAncestors[$objId])) {
                return '@cycle';
            }

            if (isset($nodeMemo[$objId])) {
                return $nodeMemo[$objId];
            }

            $activeAncestors[$objId] = true;
            try {
                $header = $node->getHeader();
                $headerPart = $this->serializePdfNodeForFingerprint($header, $activeAncestors, $nodeMemo, $depth + 1);

                $subtype = '';
                if ($header->has('Subtype')) {
                    $subtype = trim((string) $header->get('Subtype')->getContent(), "/ \t\n\r");
                }

                if ($subtype === 'Image') {
                    $serialized = "ImageObj({$headerPart})";
                } else {
                    $streamBody = $this->normalizePdfContentStream((string) $node->getContent());
                    $streamDigest = $streamBody !== '' ? hash('sha256', $streamBody) : '';
                    $serialized = "Obj({$headerPart}|stream:{$streamDigest})";
                }

                if (!str_contains($serialized, '@cycle') && !str_contains($serialized, '@max-depth')) {
                    $nodeMemo[$objId] = $serialized;
                }

                return $serialized;
            } finally {
                unset($activeAncestors[$objId]);
            }
        }

        if ($node instanceof PdfHeader) {
            $elements = $node->getElements();
            ksort($elements, SORT_STRING);
            $parts = [];
            foreach ($elements as $key => $val) {
                $keyStr = (string) $key;
                if ($keyStr === 'Parent' || $keyStr === 'Kids' || $keyStr === 'Thumb' || $keyStr === 'P') {
                    continue;
                }
                $parts[] = $keyStr . ':' . $this->serializePdfNodeForFingerprint($val, $activeAncestors, $nodeMemo, $depth + 1);
            }
            return 'H[' . implode(',', $parts) . ']';
        }

        if ($node instanceof Element) {
            $content = $node->getContent();
            if (is_array($content)) {
                $items = [];
                foreach ($content as $item) {
                    $items[] = $this->serializePdfNodeForFingerprint($item, $activeAncestors, $nodeMemo, $depth + 1);
                }
                return '[' . implode(',', $items) . ']';
            }
            if (is_object($content)) {
                return $this->serializePdfNodeForFingerprint($content, $activeAncestors, $nodeMemo, $depth + 1);
            }
            return (string) $content;
        }

        return get_debug_type($node);
    }

    /**
     * Ambil deskripsi bahasa Indonesia yang mudah dipahami manusia untuk setiap anotasi pada halaman PDF.
     *
     * @return array<int, string>
     */
    private function describePdfPageAnnotations(PdfPage $page): array
    {
        $header = $page->getHeader();
        if (!$header->has('Annots')) {
            return [];
        }

        $annotItems = $this->extractPdfAnnotationItems($header->get('Annots'));

        $labels = [];
        foreach ($annotItems as $item) {
            $annotHeader = $this->unwrapPdfHeader($item);
            if (!$annotHeader instanceof PdfHeader) {
                continue;
            }

            $subtype = $annotHeader->has('Subtype')
                ? trim((string) $annotHeader->get('Subtype')->getContent(), "/ \t\n\r")
                : 'Unknown';

            if ($subtype === 'Link' && !$annotHeader->has('AP')) {
                continue;
            }

            $humanLabel = match ($subtype) {
                'Ink'       => 'coretan bebas / tinta gambar (Ink)',
                'Highlight' => 'sorotan stabilo (Highlight)',
                'StrikeOut' => 'coretan garis tengah teks (StrikeOut)',
                'Underline',
                'Squiggly'  => 'garis bawah tambahan (Underline)',
                'Square',
                'Circle'    => 'bentuk kotak/lingkaran penutup area (Shape)',
                'Line',
                'PolyLine',
                'Polygon'   => 'garis atau poligon tambahan',
                'FreeText',
                'Text'      => 'teks tambahan / catatan komentar (Annotation)',
                'Stamp'     => 'stempel anotasi tambahan (Stamp)',
                'Redact'    => 'penandaan sensor / redaksi visual (Redact)',
                'Widget'    => 'kolom isian / formulir interaktif (Widget)',
                default     => "anotasi visual ({$subtype})",
            };

            $labels[$humanLabel] = true;
        }

        return array_keys($labels);
    }

    /**
     * Deteksi indikasi pemotongan area halaman (/CropBox) atau rotasi halaman (/Rotate).
     *
     * @return array<int, string>
     */
    private function describePdfPageGeometryFlags(PdfPage $page): array
    {
        $details = $page->getDetails();
        $flags = [];

        if (isset($details['CropBox'], $details['MediaBox']) && $details['CropBox'] !== $details['MediaBox']) {
            $flags[] = 'pemotongan area tampilan halaman (/CropBox)';
        }

        $rotate = (int) ($details['Rotate'] ?? 0);
        if ($rotate !== 0) {
            $flags[] = "rotasi orientasi halaman ({$rotate}°)";
        }

        return $flags;
    }

    /**
     * Deteksi apakah PDF merupakan dokumen hasil scan/foto (baik murni gambar maupun ber-OCR).
     *
     * @param array<int, PdfPage> $pages
     * @param array<string, PDFObject> $imageObjects
     */
    private function isScannedPdf(array $pages, array $imageObjects, int $totalTextLength): bool
    {
        if ($pages === [] || $totalTextLength === 0) {
            return true;
        }

        if ($imageObjects === []) {
            return false;
        }

        $largeImageCount = 0;
        $mediumScanImageCount = 0;

        foreach ($imageObjects as $imageObj) {
            if (!$imageObj instanceof PDFObject) {
                continue;
            }
            $details = $imageObj->getDetails();
            $width = (int) ($details['Width'] ?? 0);
            $height = (int) ($details['Height'] ?? 0);

            if ($width >= 600 && $height >= 600) {
                $largeImageCount++;
            }
            if ($width >= 400 && $height >= 500) {
                $mediumScanImageCount++;
            }
        }

        if ($largeImageCount === 0 && $mediumScanImageCount === 0) {
            return false;
        }

        $pageCount = count($pages);

        $minScannedPages = max(1, (int) ceil($pageCount * 0.75));
        if ($largeImageCount >= $minScannedPages) {
            return true;
        }

        foreach ($pages as $page) {
            $stream = (string) $page->getContent();
            if ($stream !== '' && preg_match('/(?:^|\s)[37]\s+Tr(?:\s|$)/', $stream) === 1) {
                return true;
            }
        }

        $avgCharsPerPage = $totalTextLength / $pageCount;

        return $avgCharsPerPage < 80;
    }

    /**
     * Hilangkan trailer %SIVALDEN-META di ujung PDF agar hash file penuh
     * tetap identik sebelum maupun sesudah injeksi metadata.
     */
    private function stripTrailingSivaldenMeta(string $pdfBytes): string
    {
        return (string) preg_replace('/(?:\r?\n%SIVALDEN-META:[A-Za-z0-9+\/=]+\r?\n?)+$/', '', $pdfBytes);
    }

    /**
     * Ekstraksi DOCX per halaman (jika multi-halaman) dengan penanda koordinat
     * paragraf & baris tabel, teks header/footer, serta penguncian hash media di word/media/*.
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractDocxUnits(string $absolutePath): array
    {
        $zip = new ZipArchive();
        if ($zip->open($absolutePath) !== true) {
            throw new RuntimeException('Berkas Word (.docx) rusak atau tidak valid.');
        }

        try {
            if ($zip->numFiles > self::MAX_ZIP_ENTRIES) {
                throw new RuntimeException('Jumlah entri di dalam berkas Word (.docx) melebihi batas keamanan sistem.');
            }

            $cumulativeBytes = 0;
            $documentXml = $this->readZipEntrySafely(
                $zip,
                'word/document.xml',
                self::MAX_XML_UNCOMPRESSED_BYTES,
                $cumulativeBytes
            );
            if ($documentXml === false) {
                throw new RuntimeException('Struktur konten utama word/document.xml tidak ditemukan.');
            }

            $dom = $this->loadSafeXml($documentXml);
            unset($documentXml);

            $xpath = new DOMXPath($dom);
            $xpath->registerNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

            $bodyNode = $xpath->query('/w:document/w:body')->item(0);
            if (!$bodyNode instanceof DOMElement) {
                throw new RuntimeException('Elemen utama w:body tidak ditemukan pada dokumen Word.');
            }

            $pageBuffers = [];
            $currentPage = 1;
            $paragraphCounter = 0;
            $tableCounter = 0;
            $pendingBreakFromPrevBlock = false;

            foreach ($this->collectWordBlockElements($xpath, $bodyNode) as $node) {
                $localName = $node->localName;

                if ($localName === 'p') {
                    $hasRenderedBreak = $xpath->query('.//w:lastRenderedPageBreak', $node)->length > 0;
                    $hasExplicitBreak = $this->hasExplicitPageBreak($xpath, $node);

                    if ($hasRenderedBreak) {
                        if (!$pendingBreakFromPrevBlock) {
                            $currentPage++;
                        }
                        $pendingBreakFromPrevBlock = false;
                    }

                    $paragraphText = $this->extractWordParagraphText($xpath, $node);
                    if ($paragraphText !== '') {
                        $paragraphCounter++;
                        $pageBuffers[$currentPage][] = "[Paragraf {$paragraphCounter}] {$paragraphText}";
                        $pendingBreakFromPrevBlock = false;
                    }

                    if ($hasExplicitBreak && ($paragraphText !== '' || !$hasRenderedBreak)) {
                        $currentPage++;
                        $pendingBreakFromPrevBlock = true;
                    } elseif ($hasExplicitBreak && $hasRenderedBreak) {
                        $pendingBreakFromPrevBlock = true;
                    }
                } elseif ($localName === 'tbl') {
                    $tableCounter++;
                    $this->appendWordTableRowsToPages(
                        $xpath,
                        $node,
                        $tableCounter,
                        $currentPage,
                        $pageBuffers,
                        $pendingBreakFromPrevBlock
                    );
                } else {
                    $fallbackText = $this->extractWordParagraphText($xpath, $node);
                    if ($fallbackText !== '') {
                        $paragraphCounter++;
                        $pageBuffers[$currentPage][] = "[Paragraf {$paragraphCounter}] {$fallbackText}";
                        $pendingBreakFromPrevBlock = false;
                    }
                }
            }

            ksort($pageBuffers, SORT_NUMERIC);

            $units = [];
            $unitIndex = 1;

            foreach ($pageBuffers as $pageNum => $lines) {
                $pageText = $this->normalizeText(implode("\n", $lines));
                if ($pageText === '') {
                    continue;
                }

                $units[] = [
                    'unit_index'   => $unitIndex,
                    'unit_type'    => 'page',
                    'unit_label'   => "Halaman {$pageNum}",
                    'unit_hash'    => hash('sha256', "docx-page-content:{$unitIndex}:{$pageText}"),
                    'unit_content' => $pageText,
                ];
                $unitIndex++;
            }

            $headerFooterUnits = $this->extractDocxHeaderFooterUnits($zip, $unitIndex, $cumulativeBytes);
            $units = array_merge($units, $headerFooterUnits);

            $mediaUnits = $this->extractOoxmlMediaUnits($zip, 'word/media/', $unitIndex, $cumulativeBytes);
            $units = array_merge($units, $mediaUnits);

            if ($units === []) {
                throw new RuntimeException('Dokumen Word (.docx) kosong dan tidak memiliki konten teks maupun gambar.');
            }

            return $units;
        } finally {
            $zip->close();
        }
    }

    /**
     * Ekstrak dan hash teks header/footer DOCX (word/header*.xml & word/footer*.xml)
     * secara deterministik & idempoten dengan unit_type 'page' agar kompatibel penuh
     * dengan skema tabel document_units dan DocumentVerificationService yang sudah ada.
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractDocxHeaderFooterUnits(
        ZipArchive $zip,
        int &$nextUnitIndex,
        int &$cumulativeBytes
    ): array {
        $groups = [
            'header' => [
                'label'    => 'Header',
                'root_tag' => 'hdr',
                'entries'  => [],
            ],
            'footer' => [
                'label'    => 'Footer',
                'root_tag' => 'ftr',
                'entries'  => [],
            ],
        ];

        for ($i = 0; $i < $zip->numFiles; $i++) {
            $entryName = $zip->getNameIndex($i);
            if (!is_string($entryName) || str_ends_with($entryName, '/')) {
                continue;
            }

            if (preg_match('#^word/(header|footer)\d*\.xml$#i', $entryName, $matches) === 1) {
                $kind = strtolower($matches[1]);
                $groups[$kind]['entries'][] = $entryName;
            }
        }

        $sectionUnits = [];

        foreach ($groups as $kind => $config) {
            if ($config['entries'] === []) {
                continue;
            }

            sort($config['entries'], SORT_NATURAL | SORT_FLAG_CASE);

            $seqNumber = 0;

            foreach ($config['entries'] as $entryName) {
                $sectionXml = $this->readZipEntrySafely(
                    $zip,
                    $entryName,
                    self::MAX_XML_UNCOMPRESSED_BYTES,
                    $cumulativeBytes
                );
                if ($sectionXml === false || $sectionXml === '') {
                    continue;
                }

                $dom = $this->loadSafeXml($sectionXml);
                unset($sectionXml);

                $xpath = new DOMXPath($dom);
                $xpath->registerNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

                $rootNode = $xpath->query("/w:{$config['root_tag']}")->item(0);
                if (!$rootNode instanceof DOMElement) {
                    continue;
                }

                $sectionBuffers = [];
                $currentPage = 1;
                $paragraphCounter = 0;
                $tableCounter = 0;
                $pendingBreakFromPrevBlock = false;

                foreach ($this->collectWordBlockElements($xpath, $rootNode) as $node) {
                    $localName = $node->localName;

                    if ($localName === 'p') {
                        $paragraphText = $this->extractWordParagraphText($xpath, $node);
                        if ($paragraphText !== '') {
                            $paragraphCounter++;
                            $sectionBuffers[$currentPage][] = "[Paragraf {$paragraphCounter}] {$paragraphText}";
                            $pendingBreakFromPrevBlock = false;
                        }
                    } elseif ($localName === 'tbl') {
                        $tableCounter++;
                        $this->appendWordTableRowsToPages(
                            $xpath,
                            $node,
                            $tableCounter,
                            $currentPage,
                            $sectionBuffers,
                            $pendingBreakFromPrevBlock
                        );
                    } else {
                        $fallbackText = $this->extractWordParagraphText($xpath, $node);
                        if ($fallbackText !== '') {
                            $paragraphCounter++;
                            $sectionBuffers[$currentPage][] = "[Paragraf {$paragraphCounter}] {$fallbackText}";
                            $pendingBreakFromPrevBlock = false;
                        }
                    }
                }

                if ($sectionBuffers === []) {
                    continue;
                }

                ksort($sectionBuffers, SORT_NUMERIC);
                $mergedLines = [];
                foreach ($sectionBuffers as $lines) {
                    array_push($mergedLines, ...$lines);
                }

                $sectionText = $this->normalizeText(implode("\n", $mergedLines));
                if ($sectionText === '') {
                    continue;
                }

                $seqNumber++;
                $sectionUnits[] = [
                    'unit_index'   => $nextUnitIndex,
                    'unit_type'    => 'page',
                    'unit_label'   => "{$config['label']} {$seqNumber}",
                    'unit_hash'    => hash('sha256', "docx-{$kind}-content:{$nextUnitIndex}:{$sectionText}"),
                    'unit_content' => $sectionText,
                ];
                $nextUnitIndex++;
            }
        }

        return $sectionUnits;
    }

    /**
     * Ekstraksi XLSX per worksheet serta penguncian hash seluruh media tertanam di xl/media/*.
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractXlsxUnits(string $absolutePath): array
    {
        $zip = new ZipArchive();
        if ($zip->open($absolutePath) !== true) {
            throw new RuntimeException('Berkas Excel (.xlsx) rusak atau tidak valid.');
        }

        try {
            if ($zip->numFiles > self::MAX_ZIP_ENTRIES) {
                throw new RuntimeException('Jumlah entri di dalam berkas Excel (.xlsx) melebihi batas keamanan sistem.');
            }

            $cumulativeBytes = 0;
            $sharedStrings = $this->parseXlsxSharedStrings($zip, $cumulativeBytes);
            $sheetDescriptors = $this->resolveXlsxSheetDescriptors($zip, $cumulativeBytes);

            if (count($sheetDescriptors) > self::MAX_XLSX_SHEETS) {
                throw new RuntimeException('Jumlah worksheet Excel melebihi batas maksimum (' . self::MAX_XLSX_SHEETS . ' sheet).');
            }

            $units = [];
            $unitIndex = 1;

            foreach ($sheetDescriptors as $sheetIdx => $sheet) {
                $sheetXml = $this->readZipEntrySafely(
                    $zip,
                    $sheet['path'],
                    self::MAX_XML_UNCOMPRESSED_BYTES,
                    $cumulativeBytes
                );
                if ($sheetXml === false) {
                    continue;
                }

                $sheetText = $this->parseXlsxWorksheetText($sheetXml, $sharedStrings);
                unset($sheetXml);

                if ($sheetText === '') {
                    continue;
                }

                $sheetNum = $sheetIdx + 1;
                $units[] = [
                    'unit_index'   => $unitIndex,
                    'unit_type'    => 'sheet',
                    'unit_label'   => "Sheet {$sheetNum}: {$sheet['name']}",
                    'unit_hash'    => hash('sha256', "xlsx-sheet:{$sheet['name']}:{$sheetText}"),
                    'unit_content' => $sheetText,
                ];
                $unitIndex++;
            }

            $mediaUnits = $this->extractOoxmlMediaUnits($zip, 'xl/media/', $unitIndex, $cumulativeBytes);
            $units = array_merge($units, $mediaUnits);

            if ($units === []) {
                throw new RuntimeException('Berkas Excel (.xlsx) kosong dan tidak memiliki data sel maupun gambar.');
            }

            return $units;
        } finally {
            $zip->close();
        }
    }

    /**
     * Ekstrak dan hash berkas media biner di dalam folder media OOXML (word/media/ atau xl/media/).
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractOoxmlMediaUnits(
        ZipArchive $zip,
        string $mediaPrefix,
        int &$nextUnitIndex,
        int &$cumulativeBytes
    ): array {
        $mediaEntries = [];
        $prefixLower = strtolower($mediaPrefix);

        for ($i = 0; $i < $zip->numFiles; $i++) {
            $entryName = $zip->getNameIndex($i);
            if (!is_string($entryName) || str_ends_with($entryName, '/')) {
                continue;
            }
            if (str_starts_with(strtolower($entryName), $prefixLower)) {
                $mediaEntries[] = $entryName;
            }
        }

        if ($mediaEntries === []) {
            return [];
        }

        $collected = [];
        foreach ($mediaEntries as $entryName) {
            $binary = $this->readZipEntrySafely(
                $zip,
                $entryName,
                self::MAX_MEDIA_ENTRY_BYTES,
                $cumulativeBytes
            );
            if ($binary === false || $binary === '') {
                continue;
            }

            $binaryHash = hash('sha256', $binary);
            unset($binary);

            $collected[] = [
                'base_name'   => basename($entryName),
                'binary_hash' => $binaryHash,
            ];
        }

        usort(
            $collected,
            static fn (array $a, array $b): int => [$a['binary_hash'], $a['base_name']] <=> [$b['binary_hash'], $b['base_name']]
        );

        $mediaUnits = [];
        foreach ($collected as $item) {
            $binarySha256 = $item['binary_hash'];
            $baseName = $item['base_name'];

            $mediaUnits[] = [
                'unit_index'   => $nextUnitIndex,
                'unit_type'    => 'media',
                'unit_label'   => "Media: {$baseName}",
                'unit_hash'    => hash('sha256', "media-bin:{$binarySha256}"),
                'unit_content' => $binarySha256,
            ];
            $nextUnitIndex++;
        }

        return $mediaUnits;
    }

    /**
     * Baca entri arsip ZIP melalui stream terbatas untuk mencegah Zip Bomb / Decompression Bomb.
     */
    private function readZipEntrySafely(
        ZipArchive $zip,
        string $entryName,
        int $maxBytes,
        int &$cumulativeBytes
    ): string|false {
        $stat = $zip->statName($entryName);
        if ($stat === false) {
            return false;
        }

        $declaredSize = (int) ($stat['size'] ?? 0);
        $compressedSize = (int) ($stat['comp_size'] ?? 0);

        if ($declaredSize > $maxBytes || ($cumulativeBytes + $declaredSize) > self::MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES) {
            throw new RuntimeException('Ukuran konten terkompresi di dalam arsip dokumen melebihi batas keamanan sistem.');
        }

        if ($declaredSize > 1_048_576 && $compressedSize > 0 && ($declaredSize / $compressedSize) > self::MAX_ZIP_COMPRESSION_RATIO) {
            throw new RuntimeException('Rasio kompresi arsip dokumen tidak wajar dan ditolak demi keamanan sistem.');
        }

        $stream = $zip->getStream($entryName);
        if ($stream === false) {
            return false;
        }

        $buffer = '';
        $bytesRead = 0;

        try {
            while (!feof($stream)) {
                $chunk = fread($stream, 65536);
                if ($chunk === false) {
                    throw new RuntimeException('Gagal membaca aliran data dari arsip dokumen.');
                }
                if ($chunk === '') {
                    continue;
                }

                $chunkLen = strlen($chunk);
                $bytesRead += $chunkLen;
                $cumulativeBytes += $chunkLen;

                if ($bytesRead > $maxBytes || $cumulativeBytes > self::MAX_ZIP_TOTAL_UNCOMPRESSED_BYTES) {
                    throw new RuntimeException('Ukuran konten hasil dekompresi melebihi batas maksimum yang diizinkan.');
                }

                $buffer .= $chunk;
            }
        } finally {
            fclose($stream);
        }

        return $buffer;
    }

    /**
     * Ekstraksi CSV per segmen 100 baris dengan deteksi delimiter, pemulihan baris
     * yang terbungkus tanda kutip ganda oleh editor spreadsheet, dan normalisasi NFC.
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractCsvUnits(string $absolutePath): array
    {
        $rawContent = (string) file_get_contents($absolutePath);
        if (trim($rawContent) === '') {
            throw new RuntimeException('Berkas CSV kosong dan tidak memiliki data.');
        }

        if (str_starts_with($rawContent, "\xFF\xFE")) {
            $rawContent = (string) mb_convert_encoding(substr($rawContent, 2), 'UTF-8', 'UTF-16LE');
        } elseif (str_starts_with($rawContent, "\xFE\xFF")) {
            $rawContent = (string) mb_convert_encoding(substr($rawContent, 2), 'UTF-8', 'UTF-16BE');
        } elseif (str_starts_with($rawContent, "\xEF\xBB\xBF")) {
            $rawContent = substr($rawContent, 3);
        }

        $delimiter = $this->detectCsvDelimiter($rawContent);

        $stream = fopen('php://temp', 'r+b');
        if ($stream === false) {
            throw new RuntimeException('Gagal mengalokasikan memori sementara untuk membaca CSV.');
        }

        $rawRows = [];
        try {
            fwrite($stream, $rawContent);
            unset($rawContent);
            rewind($stream);

            $nonEmptyCount = 0;
            while (($row = fgetcsv($stream, 0, $delimiter, '"', '\\')) !== false) {
                if ($row === [null]) {
                    continue;
                }
                $nonEmptyCount++;
                if ($nonEmptyCount > self::MAX_CSV_ROWS) {
                    throw new RuntimeException('Jumlah baris CSV melebihi batas maksimum (' . number_format(self::MAX_CSV_ROWS, 0, ',', '.') . ' baris).');
                }
                $rawRows[] = $row;
            }
        } finally {
            fclose($stream);
        }

        if ($rawRows === []) {
            throw new RuntimeException('Berkas CSV tidak memiliki baris data yang valid.');
        }

        $rawRows = $this->unwrapDoubleQuotedCsvRows($rawRows, $delimiter);

        $normalizedRows = [];
        $rowNumber = 0;
        foreach ($rawRows as $row) {
            $cleanCells = array_map(
                fn ($cell): string => $this->normalizeText((string) $cell),
                $row
            );
            $line = implode(' | ', $cleanCells);
            if (trim($line, " |\t\n\r\0\x0B") !== '') {
                $rowNumber++;
                $normalizedRows[] = "R{$rowNumber}: {$line}";
            }
        }
        unset($rawRows);

        if ($normalizedRows === []) {
            throw new RuntimeException('Berkas CSV tidak memiliki baris data yang valid.');
        }

        $units = [];
        $chunks = array_chunk($normalizedRows, self::CSV_ROWS_PER_CHUNK);

        foreach ($chunks as $chunkIdx => $rows) {
            $unitIndex = $chunkIdx + 1;
            $startRow = ($chunkIdx * self::CSV_ROWS_PER_CHUNK) + 1;
            $endRow = $startRow + count($rows) - 1;
            $chunkText = $this->normalizeText(implode("\n", $rows));

            $units[] = [
                'unit_index'   => $unitIndex,
                'unit_type'    => 'chunk',
                'unit_label'   => "Baris {$startRow}–{$endRow}",
                'unit_hash'    => hash('sha256', "chunk:{$unitIndex}:{$chunkText}"),
                'unit_content' => $chunkText,
            ];
        }

        return $units;
    }

    /**
     * Pulihkan baris CSV yang seluruhnya terbungkus tanda kutip ganda (mis. "a,b,""c,d"",e")
     * akibat penyimpanan ulang dari Excel / editor spreadsheet berpemisah regional berbeda,
     * tanpa memecah berkas CSV 1-kolom yang sah.
     *
     * @param array<int, array<int, string|null>> $rawRows
     * @return array<int, array<int, string|null>>
     */
    private function unwrapDoubleQuotedCsvRows(array $rawRows, string $delimiter): array
    {
        $multiColCounts = [];
        $singleColIndices = [];

        foreach ($rawRows as $idx => $row) {
            $colCount = count($row);
            if ($colCount > 1) {
                $multiColCounts[$colCount] = ($multiColCounts[$colCount] ?? 0) + 1;
            } elseif ($colCount === 1 && str_contains((string) ($row[0] ?? ''), $delimiter)) {
                $singleColIndices[] = $idx;
            }
        }

        if ($singleColIndices === []) {
            return $rawRows;
        }

        $expectedColumns = 0;

        if ($multiColCounts !== []) {
            arsort($multiColCounts);
            $expectedColumns = (int) array_key_first($multiColCounts);
        } else {
            $sampleLimit = min(25, count($singleColIndices));
            $candidateCounts = [];
            for ($s = 0; $s < $sampleLimit; $s++) {
                $sampleRow = $rawRows[$singleColIndices[$s]];
                $parsed = str_getcsv((string) ($sampleRow[0] ?? ''), $delimiter, '"', '\\');
                $cnt = count($parsed);
                if ($cnt >= 2) {
                    $candidateCounts[$cnt] = ($candidateCounts[$cnt] ?? 0) + 1;
                }
            }

            if ($candidateCounts !== []) {
                arsort($candidateCounts);
                $topCount = (int) array_key_first($candidateCounts);
                $topFreq = $candidateCounts[$topCount];
                if ($topFreq >= 2 && ($topFreq / $sampleLimit) >= 0.8) {
                    $expectedColumns = $topCount;
                }
            }
        }

        if ($expectedColumns < 2) {
            return $rawRows;
        }

        foreach ($singleColIndices as $idx) {
            for ($pass = 0; $pass < 2; $pass++) {
                $row = $rawRows[$idx];
                if (count($row) !== 1 || !str_contains((string) ($row[0] ?? ''), $delimiter)) {
                    break;
                }
                $unwrapped = str_getcsv((string) ($row[0] ?? ''), $delimiter, '"', '\\');
                if (count($unwrapped) === $expectedColumns) {
                    $rawRows[$idx] = $unwrapped;
                } else {
                    break;
                }
            }
        }

        return $rawRows;
    }

    /**
     * Normalisasi teks kanonik:
     * 1. Konversi encoding ke UTF-8 valid
     * 2. Normalisasi Unicode NFC (Normalizer::FORM_C)
     * 3. Seragamkan line-ending & spasi berlebih
     */
    private function normalizeText(string $text): string
    {
        if ($text === '') {
            return '';
        }

        if (!mb_check_encoding($text, 'UTF-8')) {
            $text = (string) mb_convert_encoding($text, 'UTF-8', 'UTF-8,ISO-8859-1,Windows-1252');
        }

        $text = (string) preg_replace('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/u', '', $text);

        if (class_exists(Normalizer::class)) {
            $nfc = Normalizer::normalize($text, Normalizer::FORM_C);
            if ($nfc !== false) {
                $text = $nfc;
            }
        }

        $text = str_replace(["\r\n", "\r"], "\n", $text);
        $lines = explode("\n", $text);
        $cleanLines = [];

        foreach ($lines as $line) {
            $collapsed = trim((string) preg_replace('/[ \t\x{00A0}]+/u', ' ', $line));
            if ($collapsed !== '') {
                $cleanLines[] = $collapsed;
            }
        }

        return implode("\n", $cleanLines);
    }

    /**
     * @return array<int, DOMElement>
     */
    private function collectWordBlockElements(DOMXPath $xpath, DOMElement $container): array
    {
        $blocks = [];

        foreach ($container->childNodes as $child) {
            if (!$child instanceof DOMElement) {
                continue;
            }

            if ($child->localName === 'sectPr') {
                continue;
            }

            if ($child->localName === 'sdt') {
                $sdtContent = $xpath->query('./w:sdtContent', $child)->item(0);
                if ($sdtContent instanceof DOMElement) {
                    array_push($blocks, ...$this->collectWordBlockElements($xpath, $sdtContent));
                }
                continue;
            }

            $blocks[] = $child;
        }

        return $blocks;
    }

    /**
     * @param array<int, array<int, string>> $pageBuffers
     */
    private function appendWordTableRowsToPages(
        DOMXPath $xpath,
        DOMElement $tableNode,
        int $tableNumber,
        int &$currentPage,
        array &$pageBuffers,
        bool &$pendingBreakFromPrevBlock
    ): void {
        $rowCounter = 0;

        foreach ($this->collectWordBlockElements($xpath, $tableNode) as $rowCandidate) {
            if ($rowCandidate->localName !== 'tr') {
                continue;
            }

            $hasRenderedBreak = $xpath->query('.//w:lastRenderedPageBreak', $rowCandidate)->length > 0;
            if ($hasRenderedBreak) {
                if (!$pendingBreakFromPrevBlock) {
                    $currentPage++;
                }
                $pendingBreakFromPrevBlock = false;
            }

            $rowCounter++;
            $cells = [];

            foreach ($this->collectWordBlockElements($xpath, $rowCandidate) as $cellCandidate) {
                if ($cellCandidate->localName !== 'tc') {
                    continue;
                }

                $cellParts = [];
                foreach ($this->collectWordBlockElements($xpath, $cellCandidate) as $cellBlock) {
                    if ($cellBlock->localName === 'tbl') {
                        $nestedRows = [];
                        foreach ($this->collectWordBlockElements($xpath, $cellBlock) as $nRow) {
                            if ($nRow->localName === 'tr') {
                                $nText = $this->extractWordParagraphText($xpath, $nRow);
                                if ($nText !== '') {
                                    $nestedRows[] = $nText;
                                }
                            }
                        }
                        if ($nestedRows !== []) {
                            $cellParts[] = implode('; ', $nestedRows);
                        }
                    } else {
                        $pText = $this->extractWordParagraphText($xpath, $cellBlock);
                        if ($pText !== '') {
                            $cellParts[] = str_replace("\n", ' ', $pText);
                        }
                    }
                }

                $cellLine = $this->normalizeText(implode(' ', $cellParts));
                if ($cellLine !== '') {
                    $cells[] = $cellLine;
                }
            }

            if ($cells !== []) {
                $joinedRow = implode(' | ', $cells);
                $pageBuffers[$currentPage][] = "[Tabel {$tableNumber}, Baris {$rowCounter}] {$joinedRow}";
                $pendingBreakFromPrevBlock = false;
            }

            if ($this->hasExplicitPageBreak($xpath, $rowCandidate)) {
                $currentPage++;
                $pendingBreakFromPrevBlock = true;
            }
        }
    }

    private function hasExplicitPageBreak(DOMXPath $xpath, DOMElement $node): bool
    {
        $brNodes = $xpath->query('.//w:br', $node);
        if ($brNodes !== false) {
            foreach ($brNodes as $br) {
                if (!$br instanceof DOMElement) {
                    continue;
                }
                $type = $br->getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'type');
                if ($type === 'page') {
                    return true;
                }
            }
        }

        $sectType = $xpath->query('./w:pPr/w:sectPr/w:type', $node)->item(0);
        if ($sectType instanceof DOMElement) {
            $val = $sectType->getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'val');
            if ($val === '' || $val === 'nextPage' || $val === 'oddPage' || $val === 'evenPage') {
                return true;
            }
        }

        return false;
    }

    private function extractWordParagraphText(DOMXPath $xpath, DOMElement $contextNode): string
    {
        $parts = [];
        $textNodes = $xpath->query('.//w:t | .//w:tab | .//w:br | .//w:cr', $contextNode);
        if ($textNodes !== false) {
            foreach ($textNodes as $item) {
                if (!$item instanceof DOMElement) {
                    continue;
                }
                if ($item->localName === 'tab') {
                    $parts[] = ' ';
                } elseif ($item->localName === 'br' || $item->localName === 'cr') {
                    $parts[] = "\n";
                } else {
                    $parts[] = $item->textContent;
                }
            }
        }

        return $this->normalizeText(implode('', $parts));
    }

    /**
     * @return array<int, string>
     */
    private function parseXlsxSharedStrings(ZipArchive $zip, int &$cumulativeBytes): array
    {
        $xml = $this->readZipEntrySafely(
            $zip,
            'xl/sharedStrings.xml',
            self::MAX_XML_UNCOMPRESSED_BYTES,
            $cumulativeBytes
        );
        if ($xml === false) {
            return [];
        }

        $dom = $this->loadSafeXml($xml);
        unset($xml);

        $xpath = new DOMXPath($dom);
        $xpath->registerNamespace('s', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');

        $strings = [];
        $siNodes = $xpath->query('//s:sst/s:si');
        if ($siNodes !== false) {
            foreach ($siNodes as $si) {
                $tParts = [];
                $tNodes = $xpath->query('.//s:t', $si);
                if ($tNodes !== false) {
                    foreach ($tNodes as $t) {
                        $tParts[] = $t->textContent;
                    }
                }
                $strings[] = $this->normalizeText(implode('', $tParts));
            }
        }

        return $strings;
    }

    /**
     * @return array<int, array{name: string, path: string}>
     */
    private function resolveXlsxSheetDescriptors(ZipArchive $zip, int &$cumulativeBytes): array
    {
        $workbookXml = $this->readZipEntrySafely(
            $zip,
            'xl/workbook.xml',
            self::MAX_XML_UNCOMPRESSED_BYTES,
            $cumulativeBytes
        );
        $relsXml = $this->readZipEntrySafely(
            $zip,
            'xl/_rels/workbook.xml.rels',
            self::MAX_XML_UNCOMPRESSED_BYTES,
            $cumulativeBytes
        );

        if ($workbookXml === false || $relsXml === false) {
            return [];
        }

        $relsDom = $this->loadSafeXml($relsXml);
        unset($relsXml);

        $relsXpath = new DOMXPath($relsDom);
        $relsXpath->registerNamespace('r', 'http://schemas.openxmlformats.org/package/2006/relationships');

        $relMap = [];
        $relNodes = $relsXpath->query('//r:Relationship');
        if ($relNodes !== false) {
            foreach ($relNodes as $rel) {
                if (!$rel instanceof DOMElement) {
                    continue;
                }
                $id = $rel->getAttribute('Id');
                $target = ltrim($rel->getAttribute('Target'), '/');
                if (!str_starts_with($target, 'xl/')) {
                    $target = 'xl/' . $target;
                }
                $relMap[$id] = $target;
            }
        }

        $wbDom = $this->loadSafeXml($workbookXml);
        unset($workbookXml);

        $wbXpath = new DOMXPath($wbDom);
        $wbXpath->registerNamespace('s', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');
        $wbXpath->registerNamespace('r', 'http://schemas.openxmlformats.org/officeDocument/2006/relationships');

        $sheets = [];
        $sheetNodes = $wbXpath->query('//s:sheets/s:sheet');
        if ($sheetNodes !== false) {
            foreach ($sheetNodes as $sheet) {
                if (!$sheet instanceof DOMElement) {
                    continue;
                }
                $name = $sheet->getAttribute('name') ?: 'Sheet';
                $rId = $sheet->getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id');
                if (isset($relMap[$rId])) {
                    $sheets[] = [
                        'name' => $this->normalizeText($name) ?: 'Sheet',
                        'path' => $relMap[$rId],
                    ];
                }
            }
        }

        return $sheets;
    }

    /**
     * @param array<int, string> $sharedStrings
     */
    private function parseXlsxWorksheetText(string $sheetXml, array $sharedStrings): string
    {
        $dom = $this->loadSafeXml($sheetXml);
        $xpath = new DOMXPath($dom);
        $xpath->registerNamespace('s', 'http://schemas.openxmlformats.org/spreadsheetml/2006/main');

        $rowLines = [];
        $rowNodes = $xpath->query('//s:sheetData/s:row');
        if ($rowNodes !== false) {
            foreach ($rowNodes as $row) {
                if (!$row instanceof DOMElement) {
                    continue;
                }
                $rowNum = $row->getAttribute('r');
                $cellValues = [];

                $cNodes = $xpath->query('./s:c', $row);
                if ($cNodes !== false) {
                    foreach ($cNodes as $cell) {
                        if (!$cell instanceof DOMElement) {
                            continue;
                        }
                        $type = $cell->getAttribute('t');
                        $val = '';

                        if ($type === 's') {
                            $vNode = $xpath->query('./s:v', $cell)->item(0);
                            $idx = $vNode !== null ? (int) trim($vNode->textContent) : -1;
                            $val = $sharedStrings[$idx] ?? '';
                        } elseif ($type === 'inlineStr') {
                            $tParts = [];
                            $tNodes = $xpath->query('.//s:is//s:t', $cell);
                            if ($tNodes !== false) {
                                foreach ($tNodes as $t) {
                                    $tParts[] = $t->textContent;
                                }
                            }
                            $val = $this->normalizeText(implode('', $tParts));
                        } elseif ($type === 'str' || $type === 'b' || $type === '') {
                            $vNode = $xpath->query('./s:v', $cell)->item(0);
                            $rawVal = $vNode !== null ? trim($vNode->textContent) : '';
                            $val = $type === 'b'
                                ? ($rawVal === '1' ? 'TRUE' : 'FALSE')
                                : $this->normalizeText($rawVal);
                        }

                        if ($val !== '') {
                            $cellValues[] = $val;
                        }
                    }
                }

                if ($cellValues !== []) {
                    $prefix = $rowNum !== '' ? "R{$rowNum}: " : '';
                    $rowLines[] = $prefix . implode(' | ', $cellValues);
                }
            }
        }

        return $this->normalizeText(implode("\n", $rowLines));
    }

    private function detectCsvDelimiter(string $content): string
    {
        $candidates = [',', ';', "\t", '|'];
        $sampleLines = array_slice(preg_split('/\r\n|\r|\n/', $content) ?: [], 0, 5);
        $sample = implode("\n", $sampleLines);

        $bestDelimiter = ',';
        $maxCount = -1;

        foreach ($candidates as $delimiter) {
            $count = substr_count($sample, $delimiter);
            if ($count > $maxCount) {
                $maxCount = $count;
                $bestDelimiter = $delimiter;
            }
        }

        return $bestDelimiter;
    }

    private function loadSafeXml(string $xmlContent): DOMDocument
    {
        if (preg_match('/<!(?:DOCTYPE|ENTITY)\b/i', $xmlContent) === 1) {
            throw new RuntimeException('Struktur XML dokumen ditolak karena mengandung deklarasi entitas yang tidak diizinkan.');
        }

        $prevUseErrors = libxml_use_internal_errors(true);
        try {
            $dom = new DOMDocument('1.0', 'UTF-8');
            $loaded = $dom->loadXML($xmlContent, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
            if (!$loaded) {
                throw new RuntimeException('Gagal membaca struktur XML dokumen Office.');
            }

            return $dom;
        } finally {
            libxml_clear_errors();
            libxml_use_internal_errors($prevUseErrors);
        }
    }
}