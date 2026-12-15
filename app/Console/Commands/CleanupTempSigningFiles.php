<?php

namespace App\Console\Commands;

use App\Models\Document;
use Illuminate\Console\Command;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Storage;

class CleanupTempSigningFiles extends Command
{
    protected $signature = 'sivalden:cleanup-temp-files';

    protected $description = 'Hapus berkas sementara penandatanganan yang telah melewati batas TTL (3 hari).';

    public function handle(): int
    {
        $ttlHours = max(1, (int) config('sivalden.signed_file_ttl_hours', 72));
        $cutoff = now()->subHours($ttlHours);
        $cutoffTimestamp = $cutoff->getTimestamp();
        $disk = Storage::disk('local');

        $deletedCount = 0;

        Document::query()
            ->whereNotNull('temp_file_path')
            ->where('temp_file_path', '!=', '')
            ->whereIn('status', ['signed', 'failed', 'revoked'])
            ->where('updated_at', '<=', $cutoff)
            ->select(['id', 'temp_file_path'])
            ->chunkById(100, function (Collection $documents) use ($disk, &$deletedCount): void {
                $cleanedIds = [];

                /** @var Document $doc */
                foreach ($documents as $doc) {
                    $path = (string) $doc->temp_file_path;
                    if ($path !== '' && $disk->exists($path)) {
                        $disk->delete($path);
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

        
        if ($disk->exists('temp-signing')) {
            $activePaths = Document::query()
                ->whereNotNull('temp_file_path')
                ->where('temp_file_path', '!=', '')
                ->pluck('temp_file_path')
                ->flip()
                ->all();

            foreach ($disk->files('temp-signing') as $filePath) {
                
                if (str_starts_with(basename($filePath), '.')) {
                    continue;
                }

                if (isset($activePaths[$filePath])) {
                    continue;
                }

                if ($disk->lastModified($filePath) <= $cutoffTimestamp) {
                    $disk->delete($filePath);
                    $deletedCount++;
                }
            }
        }

        $this->info("Pembersihan selesai (TTL {$ttlHours} jam): {$deletedCount} berkas sementara dihapus.");

        return self::SUCCESS;
    }
}