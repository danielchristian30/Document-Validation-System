<?php

namespace App\Console\Commands;

use App\Models\Document;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Storage;

class CleanupTempSigningFiles extends Command
{
    protected $signature = 'sivalden:cleanup-temp-files';

    protected $description = 'Hapus berkas sementara penandatanganan yang telah melewati batas TTL.';

    public function handle(): int
    {
        $ttlHours = max(1, (int) config('sivalden.signed_file_ttl_hours', 24));
        $cutoff = now()->subHours($ttlHours);
        $cutoffTimestamp = $cutoff->getTimestamp();
        $disk = Storage::disk('local');

        $deletedCount = 0;

        Document::query()
            ->whereNotNull('temp_file_path')
            ->whereIn('status', ['signed', 'failed', 'revoked'])
            ->where('updated_at', '<=', $cutoff)
            ->chunkById(100, function (Collection $documents) use ($disk, &$deletedCount): void {
                $cleanedIds = [];

                /** @var Document $doc */
                foreach ($documents as $doc) {
                    if ($doc->temp_file_path && $disk->exists($doc->temp_file_path)) {
                        $disk->delete($doc->temp_file_path);
                        $deletedCount++;
                    }
                    $cleanedIds[] = $doc->id;
                }

                if ($cleanedIds !== []) {
                    Document::query()
                        ->whereIn('id', $cleanedIds)
                        ->update(['temp_file_path' => null]);
                }
            });

        foreach ($disk->files('temp-signing') as $filePath) {
            if ($disk->lastModified($filePath) <= $cutoffTimestamp) {
                $disk->delete($filePath);
                $deletedCount++;
            }
        }

        $this->info("Pembersihan selesai: {$deletedCount} berkas sementara dihapus.");

        return self::SUCCESS;
    }
}