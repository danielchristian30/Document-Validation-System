<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class RevokeDocumentRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        $user = $this->user();

        return $user !== null
            && $user->role === 'admin'
            && is_string($user->bidang)
            && trim($user->bidang) !== '';
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'revoke_reason' => is_string($this->revoke_reason)
                ? trim($this->revoke_reason)
                : $this->revoke_reason,
        ]);
    }

   public function rules(): array
    {
        return [
            'revoke_reason' => ['required', 'string', 'min:10', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'revoke_reason.required' => 'Alasan pencabutan validitas wajib diisi.',
            'revoke_reason.min' => 'Alasan pencabutan minimal 10 karakter agar jelas secara audit.',
            'revoke_reason.max' => 'Alasan pencabutan maksimal 500 karakter.',
        ];
    }
}
