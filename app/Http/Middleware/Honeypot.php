<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

/**
 * Bot trap for the public auth forms. The forms carry a field that is hidden from
 * people (and from screen readers); only a script that fills in every input will
 * put anything in it. Such a request is turned away before it reaches the
 * controller, so it never costs a password check or a Turnstile verification.
 *
 * Keep FIELD in sync with resources/ts/shared/ui/HoneypotField.tsx.
 */
class Honeypot
{
    public const FIELD = 'hp_extra';

    public function handle(Request $request, Closure $next): Response
    {
        if (filled($request->input(self::FIELD))) {
            Log::notice('Honeypot field filled; request rejected.', ['ip' => $request->ip(), 'path' => $request->path()]);

            return back()->with('flash', ['type' => 'error', 'message' => __('messages.request_rejected')]);
        }

        return $next($request);
    }
}
