<?php

namespace App\Console\Commands;

use App\Models\Document;
use App\Models\User;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Log;
use Throwable;

class DeleteExpiredUsers extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'sivalden:delete-expired-users';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Menghapus otomatis akun yang dinonaktifkan selama 3 bulan atau lebih';

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $cutoff = now()->subMonthsNoOverflow(3);
        $deletedCount = 0;
        $skippedCount = 0;

        User::query()
            ->where('role', '!=', 'superadmin')
            ->where('is_active', false)
            ->whereNotNull('deactivated_at')
            ->where('deactivated_at', '<=', $cutoff)
            ->chunkById(100, function (Collection $users) use (&$deletedCount, &$skippedCount): void {
                /** @var User $user */
                foreach ($users as $user) {
                    // Jaga integritas audit: jangan hapus permanen akun yang masih terikat pada dokumen
                    $hasLinkedDocuments = Document::query()
                        ->where('uploader_id', $user->id)
                        ->orWhere('revoked_by', $user->id)
                        ->exists();

                    if ($hasLinkedDocuments) {
                        $skippedCount++;
                        continue;
                    }

                    try {
                        $user->delete();
                        $deletedCount++;
                    } catch (Throwable $e) {
                        $skippedCount++;
                        Log::warning('Gagal menghapus akun nonaktif kedaluwarsa.', [
                            'user_id' => $user->id,
                            'error'   => $e->getMessage(),
                        ]);
                    }
                }
            });

        $this->info("Pembersihan akun selesai: {$deletedCount} akun dihapus, {$skippedCount} akun dilewati (terikat dokumen/relasi).");

        return self::SUCCESS;
    }
}