<?php

namespace App\Services;

use App\Models\Document;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class DocumentNumberService
{
    private const BIDANG_CODES = [
        'TIK'         => 'TIK',
        'STATISTIK'   => 'STK',
        'PERSANDIAN'  => 'PSD',
        'PIKP'        => 'PIKP',
        'SEKRETARIAT' => 'SEK',
    ];

    /**
     * Generate nomor unik dokumen secara atomik berdasarkan bidang, kategori, waktu dan tanggal penandatanganan dokumen, nomor urut dokume
     *  {KODE_BIDANG}-{KODE_KATEGORI}-{YYYYMMDD-HHMM}-{URUT_4_DIGIT}
     */

    public function generate(Document $document, CarbonInterface $signedAt): string
    {
        $witaTime = $signedAt->copy()->timezone('Asia/Makassar');

        $bidangRaw = (string) ($document->uploader?->bidang ?? $document->category?->bidang ?? 'UMUM');
        $categoryRaw = (string) ($document->category?->name ?? 'DOKUMEN');

        $bidangCode = $this->resolveBidangCode($bidangRaw);
        $categoryCode = $this->resolveCategoryCode($categoryRaw);
        $yearMonth = $witaTime->format('Ym');
        $timestampSegment = $witaTime->format('Ymd-Hi');

        // Kunci advisory PostgreSQL per kombinasi Bidang + Kategori + Bulan
        $lockKey = "sivalden_doc_seq:{$bidangCode}:{$categoryCode}:{$yearMonth}";
        DB::statement('SELECT pg_advisory_xact_lock(hashtext(?))', [$lockKey]);

        $monthlyPrefix = "{$bidangCode}-{$categoryCode}-{$yearMonth}";

        $existingNumbers = Document::query()
            ->where('document_number', 'like', $monthlyPrefix . '%')
            ->pluck('document_number');

        $maxSequence = 0;
        foreach ($existingNumbers as $number) {
            if (is_string($number) && preg_match('/-(\d{4})$/', $number, $matches)) {
                $seq = (int) $matches[1];
                if ($seq > $maxSequence) {
                    $maxSequence = $seq;
                }
            }
        }

        $nextSequence = str_pad((string) ($maxSequence + 1), 4, '0', STR_PAD_LEFT);

        return "{$bidangCode}-{$categoryCode}-{$timestampSegment}-{$nextSequence}";
    }

    public function resolveBidangCode(string $bidang): string
    {
        $normalized = strtoupper(trim($bidang));
        if (isset(self::BIDANG_CODES[$normalized])) {
            return self::BIDANG_CODES[$normalized];
        }

        $clean = preg_replace('/[^A-Z0-9]/', '', $normalized) ?: 'UMM';
        return substr($clean, 0, 4);
    }

    public function resolveCategoryCode(string $categoryName): string
    {
        $cleanWords = preg_split(
            '/\s+/',
            trim((string) preg_replace('/[^A-Za-z0-9\s]/', ' ', strtoupper($categoryName)))
        ) ?: [];

        $words = array_values(array_filter($cleanWords, fn (string $w) => $w !== ''));

        if (count($words) === 0) {
            return 'DOK';
        }

        if (count($words) === 1) {
            return str_pad(substr($words[0], 0, 3), 3, 'X');
        }

        if (count($words) === 2) {
            $firstPart = substr($words[0], 0, 1);
            $secondPart = substr($words[1], 0, 2);
            return str_pad($firstPart . $secondPart, 3, 'X');
        }

        return substr($words[0], 0, 1)
            . substr($words[1], 0, 1)
            . substr($words[2], 0, 1);
    }
}
