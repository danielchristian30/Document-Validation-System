<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\RevokeDocumentRequest;
use App\Models\Document;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class DocumentRevocationController extends Controller
{
    /**
     * Validasi admin dan kepemilikan bidang.
     *
     * @return array{0: User, 1: string}
     */
    private function resolveAdminContext(Request $request): array
    {
        /** @var User|null $admin */
        $admin = $request->user();

        if (!$admin || $admin->role !== 'admin' || !is_string($admin->bidang) || trim($admin->bidang) === '') {
            abort(403, 'Akses ditolak. Akun admin tidak memiliki penetapan bidang yang sah.');
        }

        return [$admin, trim($admin->bidang)];
    }

    /**
     * Display a listing of the resource.
     */
    public function index(Request $request): Response
    {
        [, $bidang] = $this->resolveAdminContext($request);

        $documents = Document::query()
            ->with([
                'category:id,name',
                'uploader:id,name,bidang',
                'revoker:id,name',
            ])
            ->whereIn('status', ['signed', 'revoked'])
            ->whereHas('uploader', function ($query) use ($bidang) {
                $query->where('bidang', $bidang);
            })
            ->orderByDesc('created_at')
            ->get()
            ->map(function (Document $document) {
                /** @var Document $document */
                $isRevoked = $document->status === 'revoked';
                $signedTimestamp = $document->signed_at ?? $document->updated_at ?? $document->created_at;
                $hash = is_string($document->file_hash) ? trim($document->file_hash) : '';
                $signature = is_string($document->file_signature) ? trim($document->file_signature) : '';

                return [
                    'id' => $document->id,
                    'document_number' => $document->document_number
                        ?? ('DOC-' . strtoupper(substr((string) $document->id, 0, 8))),
                    'title' => $document->name,
                    'category_name' => $document->category?->name ?? 'Tanpa Kategori',
                    'signer_name' => $document->uploader?->name ?? '-',
                    'signed_at' => $signedTimestamp?->toIso8601String(),
                    'hash' => $hash !== '' ? $hash : null,
                    'signature' => $signature !== '' ? $signature : null,
                    'is_revoked' => $isRevoked,
                    'revoked_at' => $isRevoked ? $document->revoked_at?->toIso8601String() : null,
                    'revoked_by' => $isRevoked ? ($document->revoker?->name ?? 'Admin Bidang') : null,
                    'revoked_reason' => $isRevoked ? $document->revoked_reason : null,
                ];
            })
            ->values();

        return Inertia::render('Admin/DocumentManagement/Revocations/Index', [
            'documents' => $documents,
            'bidang' => $bidang,
        ]);
    }

    /**
     * Cabut validitas tanda tangan digital dokumen secara permanen (signed -> revoked).
     */
    public function revoke(RevokeDocumentRequest $request, string $document): RedirectResponse
    {
        [$admin, $bidang] = $this->resolveAdminContext($request);
        $validated = $request->validated();

        $documentLabel = DB::transaction(function () use ($admin, $bidang, $validated, $document): string {
            /** @var Document $lockedDocument */
            $lockedDocument = Document::query()
                ->with('uploader:id,name,bidang')
                ->whereKey($document)
                ->lockForUpdate()
                ->firstOrFail();

            $uploaderBidang = trim((string) ($lockedDocument->uploader?->bidang ?? ''));
            if ($uploaderBidang === '' || $uploaderBidang !== $bidang) {
                abort(403, 'Anda tidak berwenang mencabut dokumen milik bidang lain.');
            }

            if ($lockedDocument->status === 'revoked') {
                throw ValidationException::withMessages([
                    'revoked_reason' => 'Validitas dokumen ini sudah dicabut sebelumnya.',
                ]);
            }

            if ($lockedDocument->status !== 'signed') {
                throw ValidationException::withMessages([
                    'revoked_reason' => 'Hanya dokumen dengan status tanda tangan sah (signed) yang dapat dicabut.',
                ]);
            }

            $lockedDocument->update([
                'status' => 'revoked',
                'revoked_at' => now(),
                'revoked_by' => $admin->id,
                'revoked_reason' => $validated['revoked_reason'],
            ]);

            return $lockedDocument->document_number
                ?? ('DOC-' . strtoupper(substr((string) $lockedDocument->id, 0, 8)));
        });

        return redirect()
            ->route('admin.document-management.revocations.index')
            ->with('success', "Validitas tanda tangan dokumen {$documentLabel} berhasil dicabut.");
    }
}
