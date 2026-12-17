<?php

namespace App\Console\Commands;

use App\Services\SigningKeyService;
use Illuminate\Console\Command;
use Throwable;

class GenerateKeysCommand extends Command
{
    protected $signature = 'sivalden:generate-keys {--force : Timpa pasangan kunci lama dan perbarui cache Redis}';
    protected $description = 'Generate pasangan kunci Ed25519 terenkripsi (private.pem & public.pem) di storage/app/keys/';

    public function handle(SigningKeyService $keyService): int
    {
        $passphrase = (string) config('sivalden.keys.passphrase');

        if ($passphrase === '') {
            $passphrase = (string) $this->secret('Masukkan passphrase untuk mengenkripsi private.pem (minimal 12 karakter)');
        }

        if (mb_strlen($passphrase) < 12) {
            $this->error('Passphrase minimal 12 karakter. Pastikan SIVALDEN_KEY_PASSPHRASE juga terisi di .env agar Queue Worker dapat membaca kunci.');
            return self::FAILURE;
        }

        try {
            $publicPem = $keyService->generateAndStoreKeyPair(
                passphrase: $passphrase,
                force: (bool) $this->option('force')
            );

            $this->info('Pasangan kunci Ed25519 berhasil dibuat di storage/app/keys/ (chmod 600) dan cache Redis telah diperbarui.');
            $this->newLine();
            $this->line($publicPem);

            return self::SUCCESS;
        } catch (Throwable $e) {
            $this->error($e->getMessage());
            return self::FAILURE;
        }
    }
}