<?php

namespace App\Http\Middleware;

use Illuminate\Http\Middleware\TrustProxies as Middleware;

/**
 * Reads the trusted proxy list from config at request time. bootstrap/app.php's
 * withMiddleware() callback runs before .env and config are loaded, so the
 * list can't be resolved there.
 */
class TrustProxies extends Middleware
{
    protected function proxies()
    {
        $proxies = array_values(array_filter(array_map(
            'trim',
            explode(',', (string) config('app.trusted_proxies')),
        )));

        return in_array('*', $proxies, true) ? '*' : $proxies;
    }
}
