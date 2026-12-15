<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use App\Models\DocumentVerification;
use App\Services\DocumentVerificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;
use Inertia\Response;
use Throwable;

class DocumentValidationController extends Controller
{
    public function __construct(
        private readonly DocumentVerificationService $verificationService,
    ) {}

    public function index(): Response
    {
        return Inertia::render('Validation/Index');
    }

    public function verify(Request $request): JsonResponse
    {
        $validated = $request->validate(
            [
                'document' => [
                    'required',
                    'file',
                    'extensions:pdf,docx,xlsx,csv',
                    'max:10240',
                ],
            ],
            [
                'document.required'   => 'Silakan pilih atau seret berkas dokumen terlebih dahulu.',
                'document.file'       => 'Berkas yang diunggah tidak valid.',
                'document.extensions' => 'Format berkas harus berupa PDF, DOCX, XLSX, atau CSV.',
                'document.max'        => 'Ukuran berkas maksimal adalah 10 MB.',
            ]
        );

        /** @var UploadedFile $file */
        $file = $validated['document'];
        $tempPath = $file->getRealPath();

        if ($tempPath === false || !is_file($tempPath)) {
            return response()->json([
                'message' => 'Berkas unggahan gagal dibaca oleh server.',
            ], 422);
        }

        try {
            $extension = strtolower($file->getClientOriginalExtension() ?: 'pdf');
            $originalFilename = $file->getClientOriginalName();

            $result = $this->verificationService->verifyUploadedFile(
                $tempPath,
                $extension,
                $originalFilename
            );

            // Opsi A: Catat setiap peristiwa verifikasi dokumen terdaftar ke document_verifications
            if (!empty($result['document_id'])) {
                DocumentVerification::create([
                    'document_id' => $result['document_id'],
                    'ip_address'  => $request->ip(),
                    'user_agent'  => mb_substr((string) ($request->userAgent() ?? ''), 0, 255),
                    'created_at'  => now(),
                ]);
            }

            return response()->json([
                'result' => [
                    'status'              => $result['status'],
                    'title'               => $result['title'],
                    'summary'             => $result['summary'],
                    'cryptographic_valid' => $result['cryptographic_valid'],
                    'content_intact'      => $result['content_intact'],
                    'uploaded_file'       => [
                        'name' => $originalFilename,
                        'size' => (int) ($file->getSize() ?? 0),
                    ],
                    'document'            => $result['document'],
                    'comparison'          => $result['comparison'],
                ],
            ]);
        } catch (Throwable $e) {
            Log::error('Gagal memverifikasi dokumen publik', [
                'filename' => $file->getClientOriginalName(),
                'error'    => $e->getMessage(),
                'trace'    => $e->getTraceAsString(),
            ]);

            return response()->json([
                'message' => config('app.debug')
                    ? 'Error verifikasi: ' . $e->getMessage()
                    : 'Terjadi kesalahan internal saat memverifikasi dokumen.',
            ], 500);
        }
    }
}