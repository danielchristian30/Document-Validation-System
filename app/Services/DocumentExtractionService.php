<?php

namespace App\Services;

use DOMDocument;
use DOMElement;
use DOMXPath;
use Normalizer;
use RuntimeException;
use Smalot\PdfParser\Document as PdfDocument;
use Smalot\PdfParser\Page as PdfPage;
use Smalot\PdfParser\Parser as PdfParser;
use Smalot\PdfParser\PDFObject;
use Throwable;
use ZipArchive;

class DocumentExtractionService
{
    private const CSV_ROWS_PER_CHUNK = 100;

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
        if (!is_file($absolutePath) || !is_readable($absolutePath)) {
            throw new RuntimeException('Berkas dokumen tidak ditemukan atau tidak dapat dibaca.');
        }

        $ext = strtolower(trim($extension));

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
     * Ekstraksi PDF:
     * - Jika terdeteksi sebagai PDF hasil scan/foto (dengan atau tanpa lapisan teks OCR),
     *   arahkan seluruhnya ke full-file binary hash ('raw_file') agar anti-manipulasi visual.
     * - Jika PDF digital asli, ekstrak teks per halaman ('page') + kunci objek gambar ('media').
     *
     * @return array<int, array{unit_index: int, unit_type: string, unit_label: string, unit_hash: string, unit_content: string}>
     */
    private function extractPdfUnits(string $absolutePath): array
    {
        $rawBytes = (string) file_get_contents($absolutePath);
        if (!str_starts_with(ltrim($rawBytes), '%PDF-')) {
            throw new RuntimeException('Berkas bukan dokumen PDF yang valid.');
        }

        try {
            $parser = new PdfParser();
            $pdf = $parser->parseFile($absolutePath);
            $pages = $pdf->getPages();
        } catch (Throwable $e) {
            $msg = strtolower($e->getMessage());
            if (str_contains($msg, 'secured') || str_contains($msg, 'encrypt') || str_contains($msg, 'password')) {
                throw new RuntimeException('Berkas PDF terproteksi kata sandi tidak dapat diproses.');
            }
            throw new RuntimeException('Berkas PDF rusak atau tidak dapat dibaca oleh parser.');
        }

        $pageUnits = [];
        $totalTextLength = 0;

        foreach ($pages as $idx => $page) {
            $pageNumber = $idx + 1;
            $normalizedText = $this->normalizeText((string) $page->getText());
            $totalTextLength += mb_strlen(preg_replace('/\s+/u', '', $normalizedText) ?? '');

            $pageUnits[] = [
                'unit_index'   => $pageNumber,
                'unit_type'    => 'page',
                'unit_label'   => "Halaman {$pageNumber}",
                'unit_hash'    => hash('sha256', "page:{$pageNumber}:{$normalizedText}"),
                'unit_content' => $normalizedText,
            ];
        }

        $imageObjects = $pdf->getObjectsByType('XObject', 'Image');

        if ($this->isScannedPdf($pages, $imageObjects, $totalTextLength)) {
            $cleanPdfBytes = $this->stripTrailingSivaldenMeta($rawBytes);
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

        // Kunci objek gambar tertanam pada PDF digital asli (mis. stempel/tanda tangan visual/grafik)
        if ($imageObjects !== []) {
            $imageEntries = [];
            foreach ($imageObjects as $objId => $imageObj) {
                if (!$imageObj instanceof PDFObject) {
                    continue;
                }
                $binary = (string) $imageObj->getContent();
                if ($binary === '') {
                    continue;
                }
                $imageEntries[(string) $objId] = $binary;
            }

            ksort($imageEntries, SORT_NATURAL);

            $mediaNumber = 1;
            foreach ($imageEntries as $binary) {
                $binarySha256 = hash('sha256', $binary);
                $units[] = [
                    'unit_index'   => $nextUnitIndex,
                    'unit_type'    => 'media',
                    'unit_label'   => "Media PDF #{$mediaNumber}",
                    'unit_hash'    => hash('sha256', "pdf-media:{$nextUnitIndex}:{$binarySha256}"),
                    'unit_content' => '',
                ];
                $nextUnitIndex++;
                $mediaNumber++;
            }
        }

        return $units;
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
        }

        if ($largeImageCount === 0) {
            return false;
        }

        $pageCount = count($pages);

        // Jika >= 75% halaman memiliki gambar scan besar tersendiri (mis. 1/1, 2/2, 3/3),
        // perlakukan langsung sebagai PDF scan utuh (abaikan lapisan OCR).
        $minScannedPages = max(1, (int) ceil($pageCount * 0.75));
        if ($largeImageCount >= $minScannedPages) {
            return true;
        }

        // Deteksi mode rendering teks OCR tak terlihat ("3 Tr") atau clipping ("7 Tr")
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
        return (string) preg_replace('/\r?\n%SIVALDEN-META:[A-Za-z0-9+\/=]+\r?\n?$/', '', $pdfBytes);
    }

    /**
     * Ekstraksi DOCX per bagian heading (termasuk teks dalam tabel)
     * serta penguncian hash seluruh berkas media tertanam di word/media/*.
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
            $documentXml = $zip->getFromName('word/document.xml');
            if ($documentXml === false) {
                throw new RuntimeException('Struktur konten utama word/document.xml tidak ditemukan.');
            }

            $dom = $this->loadSafeXml($documentXml);
            $xpath = new DOMXPath($dom);
            $xpath->registerNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

            $sections = [];
            $currentTitle = 'Bagian Utama';
            $currentBuffer = [];

            $bodyChildren = $xpath->query('/w:document/w:body/*');
            if ($bodyChildren !== false) {
                foreach ($bodyChildren as $node) {
                    if (!$node instanceof DOMElement) {
                        continue;
                    }

                    $localName = $node->localName;
                    if ($localName === 'sectPr') {
                        continue;
                    }

                    if ($localName === 'p') {
                        $styleNode = $xpath->query('./w:pPr/w:pStyle', $node)->item(0);
                        $styleVal = $styleNode instanceof DOMElement
                            ? $styleNode->getAttributeNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'val')
                            : '';

                        $paragraphText = $this->extractWordNodeText($xpath, $node);

                        if ($this->isHeadingStyle($styleVal) && $paragraphText !== '') {
                            if ($currentBuffer !== []) {
                                $sections[] = [
                                    'title' => $currentTitle,
                                    'text'  => $this->normalizeText(implode("\n", $currentBuffer)),
                                ];
                                $currentBuffer = [];
                            }
                            $currentTitle = mb_substr($paragraphText, 0, 120);
                            $currentBuffer[] = $paragraphText;
                            continue;
                        }

                        if ($paragraphText !== '') {
                            $currentBuffer[] = $paragraphText;
                        }
                    } elseif ($localName === 'tbl') {
                        $tableRows = [];
                        $trNodes = $xpath->query('.//w:tr', $node);
                        if ($trNodes !== false) {
                            foreach ($trNodes as $tr) {
                                $cells = [];
                                $tcNodes = $xpath->query('./w:tc', $tr);
                                if ($tcNodes !== false) {
                                    foreach ($tcNodes as $tc) {
                                        $cells[] = $this->extractWordNodeText($xpath, $tc);
                                    }
                                }
                                $rowLine = implode(' | ', array_filter($cells, static fn (string $c): bool => $c !== ''));
                                if ($rowLine !== '') {
                                    $tableRows[] = $rowLine;
                                }
                            }
                        }

                        if ($tableRows !== []) {
                            $currentBuffer[] = implode("\n", $tableRows);
                        }
                    } else {
                        $fallbackText = $this->extractWordNodeText($xpath, $node);
                        if ($fallbackText !== '') {
                            $currentBuffer[] = $fallbackText;
                        }
                    }
                }
            }

            if ($currentBuffer !== []) {
                $sections[] = [
                    'title' => $currentTitle,
                    'text'  => $this->normalizeText(implode("\n", $currentBuffer)),
                ];
            }

            $units = [];
            $unitIndex = 1;

            foreach ($sections as $secIdx => $sec) {
                if ($sec['text'] === '') {
                    continue;
                }
                $labelNum = $secIdx + 1;
                $label = $sec['title'] === 'Bagian Utama' && count($sections) === 1
                    ? 'Bagian 1: Konten Utama'
                    : "Bagian {$labelNum}: {$sec['title']}";

                $units[] = [
                    'unit_index'   => $unitIndex,
                    'unit_type'    => 'section',
                    'unit_label'   => $label,
                    'unit_hash'    => hash('sha256', "section:{$unitIndex}:{$sec['text']}"),
                    'unit_content' => $sec['text'],
                ];
                $unitIndex++;
            }

            // Kunci seluruh gambar/media tertanam di dalam word/media/*
            $mediaUnits = $this->extractOoxmlMediaUnits($zip, 'word/media/', $unitIndex);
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
            $sharedStrings = $this->parseXlsxSharedStrings($zip);
            $sheetDescriptors = $this->resolveXlsxSheetDescriptors($zip);

            $units = [];
            $unitIndex = 1;

            foreach ($sheetDescriptors as $sheetIdx => $sheet) {
                $sheetXml = $zip->getFromName($sheet['path']);
                if ($sheetXml === false) {
                    continue;
                }

                $sheetText = $this->parseXlsxWorksheetText($sheetXml, $sharedStrings);
                if ($sheetText === '') {
                    continue;
                }

                $sheetNum = $sheetIdx + 1;
                $units[] = [
                    'unit_index'   => $unitIndex,
                    'unit_type'    => 'sheet',
                    'unit_label'   => "Sheet {$sheetNum}: {$sheet['name']}",
                    'unit_hash'    => hash('sha256', "sheet:{$unitIndex}:{$sheet['name']}:{$sheetText}"),
                    'unit_content' => $sheetText,
                ];
                $unitIndex++;
            }

            // Kunci seluruh gambar/media tertanam di dalam xl/media/*
            $mediaUnits = $this->extractOoxmlMediaUnits($zip, 'xl/media/', $unitIndex);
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
    private function extractOoxmlMediaUnits(ZipArchive $zip, string $mediaPrefix, int &$nextUnitIndex): array
    {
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

        sort($mediaEntries, SORT_STRING);

        $mediaUnits = [];
        foreach ($mediaEntries as $entryName) {
            $binary = $zip->getFromName($entryName);
            if ($binary === false || $binary === '') {
                continue;
            }

            $baseName = basename($entryName);
            $binarySha256 = hash('sha256', $binary);

            $mediaUnits[] = [
                'unit_index'   => $nextUnitIndex,
                'unit_type'    => 'media',
                'unit_label'   => "Media: {$baseName}",
                'unit_hash'    => hash('sha256', "media:{$nextUnitIndex}:{$baseName}:{$binarySha256}"),
                'unit_content' => '',
            ];
            $nextUnitIndex++;
        }

        return $mediaUnits;
    }

    /**
     * Ekstraksi CSV per segmen 100 baris dengan deteksi delimiter dan normalisasi NFC.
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

        try {
            fwrite($stream, $rawContent);
            rewind($stream);

            $normalizedRows = [];
            while (($row = fgetcsv($stream, 0, $delimiter, '"', '\\')) !== false) {
                if ($row === [null]) {
                    continue;
                }
                $cleanCells = array_map(
                    fn ($cell): string => $this->normalizeText((string) $cell),
                    $row
                );
                $line = implode(' | ', $cleanCells);
                if (trim($line, " |\t\n\r\0\x0B") !== '') {
                    $normalizedRows[] = $line;
                }
            }
        } finally {
            fclose($stream);
        }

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

    private function extractWordNodeText(DOMXPath $xpath, DOMElement $contextNode): string
    {
        $parts = [];
        $textNodes = $xpath->query('.//w:t | .//w:tab | .//w:br', $contextNode);
        if ($textNodes !== false) {
            foreach ($textNodes as $item) {
                if (!$item instanceof DOMElement) {
                    continue;
                }
                if ($item->localName === 'tab') {
                    $parts[] = ' ';
                } elseif ($item->localName === 'br') {
                    $parts[] = "\n";
                } else {
                    $parts[] = $item->textContent;
                }
            }
        }

        return $this->normalizeText(implode('', $parts));
    }

    private function isHeadingStyle(string $styleVal): bool
    {
        if ($styleVal === '') {
            return false;
        }

        return (bool) preg_match('/^(heading\s*[1-6]|judul|bab|title|subtitle)$/i', trim($styleVal));
    }

    /**
     * @return array<int, string>
     */
    private function parseXlsxSharedStrings(ZipArchive $zip): array
    {
        $xml = $zip->getFromName('xl/sharedStrings.xml');
        if ($xml === false) {
            return [];
        }

        $dom = $this->loadSafeXml($xml);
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
    private function resolveXlsxSheetDescriptors(ZipArchive $zip): array
    {
        $workbookXml = $zip->getFromName('xl/workbook.xml');
        $relsXml = $zip->getFromName('xl/_rels/workbook.xml.rels');

        if ($workbookXml === false || $relsXml === false) {
            return [];
        }

        $relsDom = $this->loadSafeXml($relsXml);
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
        $dom = new DOMDocument('1.0', 'UTF-8');
        $loaded = @$dom->loadXML($xmlContent, LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING);
        if (!$loaded) {
            throw new RuntimeException('Gagal membaca struktur XML dokumen Office.');
        }

        return $dom;
    }
}