<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;

/**
 * Server-chosen names for uploaded images.
 *
 * Upload validation checks the file's detected content type, but the media
 * library would otherwise keep the client's file name and extension. A JPEG
 * named `poc.html` would then be published on the public disk under an
 * extension the web server may serve as HTML. Naming the file ourselves,
 * with the extension that matches the detected content, closes that gap.
 */
final class MediaFileName
{
    private const EXTENSIONS = [
        'image/jpeg' => 'jpg',
        'image/png' => 'png',
        'image/webp' => 'webp',
    ];

    public static function for(UploadedFile $file, string $prefix): string
    {
        $extension = self::EXTENSIONS[$file->getMimeType()] ?? 'jpg';

        return $prefix.'-'.Str::lower(Str::random(16)).'.'.$extension;
    }
}
