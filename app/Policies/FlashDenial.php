<?php

namespace App\Policies;

use Illuminate\Auth\Access\Response;

/**
 * A policy denial that a browser request gets as "redirect back with an
 * error flash" (the admin panel's in-page error) instead of a 403 page.
 * JSON requests still get a 403 with the message. See bootstrap/app.php.
 */
final class FlashDenial
{
    public const CODE = 'flash';

    public static function because(string $message): Response
    {
        return Response::deny($message, self::CODE);
    }
}
