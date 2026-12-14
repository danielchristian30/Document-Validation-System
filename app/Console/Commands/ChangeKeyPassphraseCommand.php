<?php

namespace App\Console\Commands;

use App\Services\SigningKeyService;
use Illuminate\Console\Command;
use Throwable;

class ChangeKeyPassphraseCommand extends Command
{
    protected $signature = 'sivalden:change-passphrase';
    protected $description = 'Ganti passphrase enkripsi private.pem tanpa mengubah pasangan kunci Ed25519';

    public function handle(SigningKeyService $keyService): int
    {
        $oldPassphrase = (string) config('sivalden.keys.passphrase');
        if ($oldPassphrase === '') {
            $oldPassphrase = (string) $this->secret('Masukkan passphrase lama');
        }

        $newPassphrase = (string) $this->secret('Masukkan passphrase baru (minimal 12 karakter)');
        $confirmPassphrase = (string) $this->secret('Ulangi passphrase baru');

        if ($newPassphrase !== $confirmPassphrase) {
            $this->error('Konfirmasi passphrase baru tidak cocok.');
            return self::FAILURE;
        }

        try {
            $keyService->changePassphrase($oldPassphrase, $newPassphrase);

            $this->info('File private.pem berhasil dienkripsi ulang dengan passphrase baru.');
            $this->warn('Segera perbarui nilai SIVALDEN_KEY_PASSPHRASE di file .env lalu jalankan: php artisan config:clear');

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error($e->getMessage());
            return self::FAILURE;
        }
    }
}