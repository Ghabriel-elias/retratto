<?php

use App\Models\Photo;
use Illuminate\Support\Facades\Artisan;

Artisan::command('app:purge-photos', function () {
    Photo::purgeExpired();
    $this->info('Expired photos deleted.');
})->purpose('Delete generated photos older than the retention window');
