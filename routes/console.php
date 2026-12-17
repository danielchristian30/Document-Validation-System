<?php

use App\Console\Commands\CleanupTempSigningFiles;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

Schedule::command('sivalden:cleanup-temp-files')
    ->hourly()
    ->withoutOverlapping();

Schedule::command('app:delete-expired-users')
    ->dailyAt('01:00')
    ->timezone('Asia/Makassar')
    ->withoutOverlapping();