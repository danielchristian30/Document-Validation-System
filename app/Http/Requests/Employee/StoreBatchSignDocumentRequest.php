<?php

namespace App\Http\Requests\Employee;

use App\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreBatchSignDocumentRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        return $user !== null
            && $user->role === 'employee'
            && $user->is_active
            && is_string($user->bidang)
            && trim($user->bidang) !== '';
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $bidang = trim((string) $this->user()?->bidang);

        return [
            'category_id' => [
                'required',
                'uuid',
                Rule::exists(Category::class, 'id')
                    ->where('bidang', $bidang)
                    ->where('is_active', true),
            ],
            'documents' => ['required', 'array', 'min:1', 'max:10'],
            'documents.*.title' => ['required', 'string', 'min:2', 'max:255'],
            'documents.*.file' => [
                'required',
                'file',
                'max:10240', // 10 MB per berkas
                'mimes:pdf,docx,xlsx,csv',
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'category_id.required'       => 'Kategori dokumen bidang wajib dipilih.',
            'category_id.exists'         => 'Kategori dokumen tidak valid atau sudah dinonaktifkan.',
            'documents.required'         => 'Unggah minimal 1 berkas PDF, DOCX, XLSX, atau CSV.',
            'documents.max'              => 'Maksimal 10 berkas dapat ditandatangani dalam satu batch.',
            'documents.*.title.required' => 'Setiap dokumen wajib memiliki judul.',
            'documents.*.title.max'      => 'Judul dokumen maksimal 255 karakter.',
            'documents.*.file.required'  => 'Berkas dokumen wajib diunggah.',
            'documents.*.file.max'       => 'Ukuran setiap berkas maksimal 10 MB.',
            'documents.*.file.mimes'     => 'Format berkas harus berupa PDF, Word (.docx), Excel (.xlsx), atau CSV (.csv).',
        ];
    }
}