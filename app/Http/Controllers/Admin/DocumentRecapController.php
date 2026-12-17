<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Category;
use App\Models\Document;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Activitylog\Models\Activity;

class DocumentRecapController extends Controller
{
    public function index(Request $request): Response
    {
        $bidang = trim((string) ($request->user()?->bidang ?? ''));

        $recapData = [
            '7hari'  => $this->buildPeriodRecap($bidang, now()->subDays(6)->startOfDay()),
            '30hari' => $this->buildPeriodRecap($bidang, now()->subDays(29)->startOfDay()),
            'semua'  => $this->buildPeriodRecap($bidang, null),
        ];

        $logs = $this->getDocumentActivityLogs($bidang);

        return Inertia::render('Admin/DocumentRecap/Index', [
            'recapData' => $recapData,
            'logs'      => $logs,
        ]);
    }

    private function applyBidangScope(Builder $query, string $bidang): Builder
    {
        if ($bidang === '') {
            return $query->whereRaw('1 = 0');
        }

        return $query->whereHas('category', fn (Builder $q) => $q->where('bidang', $bidang));
    }

    private function buildPeriodRecap(string $bidang, ?DateTimeInterface $startDate): array
    {
        $baseQuery = Document::query();
        $this->applyBidangScope($baseQuery, $bidang);

        if ($startDate) {
            $baseQuery->where('documents.created_at', '>=', $startDate);
        }

        $revoked = (clone $baseQuery)
            ->where(function (Builder $q) {
                $q->whereNotNull('documents.revoked_at')
                  ->orWhere('documents.status', 'revoked');
            })
            ->count();

        $valid = (clone $baseQuery)
            ->whereNull('documents.revoked_at')
            ->where('documents.status', 'signed')
            ->count();

        $total = $valid + $revoked;

        $cats = Category::query()
            ->where('categories.bidang', $bidang)
            ->leftJoin('documents', function ($join) use ($startDate) {
                $join->on('categories.id', '=', 'documents.category_id')
                     ->whereIn('documents.status', ['signed', 'revoked']);
                if ($startDate) {
                    $join->where('documents.created_at', '>=', $startDate);
                }
            })
            ->select('categories.name', DB::raw('COUNT(documents.id) as total'))
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('total')
            ->orderBy('categories.name')
            ->get()
            ->map(fn ($row) => [$row->name, (int) $row->total])
            ->values()
            ->all();

        $topValidatedQuery = Document::query();
        $this->applyBidangScope($topValidatedQuery, $bidang);

        $topValidated = $topValidatedQuery
            ->whereHas('verifications', function (Builder $q) use ($startDate) {
                if ($startDate) {
                    $q->where('created_at', '>=', $startDate);
                }
            })
            ->withCount([
                'verifications as verifications_count' => function (Builder $q) use ($startDate) {
                    if ($startDate) {
                        $q->where('created_at', '>=', $startDate);
                    }
                },
            ])
            ->orderByDesc('verifications_count')
            ->limit(5)
            ->get(['id', 'document_number', 'name'])
            ->map(fn ($doc) => [
                'id'              => (string) $doc->id,
                'document_number' => $doc->document_number ?? '-',
                'title'           => $doc->name ?? 'Tanpa Judul',
                'verifications'   => (int) $doc->verifications_count,
            ])
            ->values()
            ->all();

        return [
            'total'        => $total,
            'valid'        => $valid,
            'revoked'      => $revoked,
            'topValidated' => $topValidated,
            'cats'         => $cats,
        ];
    }

    private function getDocumentActivityLogs(string $bidang): array
    {
        return Activity::query()
            ->where('log_name', 'document-activity')
            ->whereHasMorph('subject', [Document::class], function (Builder $q) use ($bidang) {
                $this->applyBidangScope($q, $bidang);
            })
            ->with(['causer', 'subject.category'])
            ->latest('created_at')
            ->limit(250)
            ->get()
            ->map(function ($log) {
                $doc = $log->subject;
                $statusLabel = match (true) {
                    $doc?->revoked_at !== null || $doc?->status === 'revoked' => 'Dicabut',
                    $doc?->status === 'failed'                                => 'Gagal',
                    in_array($doc?->status, ['pending', 'processing'], true)  => 'Proses',
                    default                                                   => 'Valid',
                };

                return [
                    'id'         => $log->id,
                    'document'   => $doc?->name ?? 'Dokumen',
                    'category'   => $doc?->category?->name ?? 'Tanpa Kategori',
                    'actor'      => $log->causer?->name ?? $log->causer?->username ?? 'Sistem',
                    'action'     => $log->description ?: 'Aktivitas dokumen',
                    'date'       => $log->created_at?->locale('id')->translatedFormat('d M Y, H.i') ?? '-',
                    'created_at' => $log->created_at?->toIso8601String(),
                    'status'     => $statusLabel,
                ];
            })
            ->values()
            ->all();
    }
}