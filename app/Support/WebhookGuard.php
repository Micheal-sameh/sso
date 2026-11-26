<?php

namespace App\Support;

use InvalidArgumentException;

/**
 * Guards outbound webhook calls against SSRF: the admin-supplied URL must
 * resolve only to public addresses, so it can't be aimed at internal services
 * or cloud metadata endpoints. Returns Guzzle options that pin the connection
 * to the vetted IP (closing the DNS-rebinding gap) and disable redirects.
 */
class WebhookGuard
{
    /**
     * @return array<string, mixed>
     *
     * @throws InvalidArgumentException
     */
    public static function options(string $url): array
    {
        $parts = parse_url($url);
        $host = $parts['host'] ?? null;

        if ($host === null || ! in_array($parts['scheme'] ?? '', ['http', 'https'], true)) {
            throw new InvalidArgumentException('Webhook URL is not a valid http(s) URL.');
        }

        // "example.com." resolves like "example.com" but wouldn't match the
        // CURLOPT_RESOLVE pin below, letting curl resolve it again unchecked.
        if (str_ends_with($host, '.')) {
            throw new InvalidArgumentException("Webhook host [{$host}] must not end with a dot.");
        }

        $port = $parts['port'] ?? (($parts['scheme'] === 'https') ? 443 : 80);
        $ips = filter_var($host, FILTER_VALIDATE_IP) ? [$host] : (gethostbynamel($host) ?: []);

        if ($ips === []) {
            throw new InvalidArgumentException("Webhook host [{$host}] does not resolve.");
        }

        // Loopback is allowed only in local development, so a staging or
        // misnamed environment can't be pointed at its own internal services.
        $allowLoopback = app()->environment('local', 'testing');

        foreach ($ips as $ip) {
            $isLoopback = $ip === '::1' || str_starts_with($ip, '127.');

            if ($isLoopback && $allowLoopback) {
                continue;
            }

            // GLOBAL_RANGE also excludes ranges the PRIV/RES flags miss, e.g.
            // 100.64.0.0/10 (CGNAT), 198.18.0.0/15 and 192.0.0.0/24.
            if (! filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE | FILTER_FLAG_GLOBAL_RANGE)) {
                throw new InvalidArgumentException("Webhook host [{$host}] resolves to a non-public address.");
            }
        }

        return [
            'allow_redirects' => false,
            // An HTTP(S)_PROXY in the environment would bypass the IP pin.
            'proxy' => '',
            'curl' => [CURLOPT_RESOLVE => ["{$host}:{$port}:{$ips[0]}"]],
        ];
    }
}
