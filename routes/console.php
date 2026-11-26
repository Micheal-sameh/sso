<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

// Drop revoked and long-expired tokens/auth codes, so the token tables (and
// every "which apps is this user signed in to" lookup) stay small.
Schedule::command('passport:purge')->daily();

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');
