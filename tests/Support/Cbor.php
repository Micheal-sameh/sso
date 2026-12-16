<?php

namespace Tests\Support;

/** Just enough CBOR (RFC 8949) to build a WebAuthn attestation object. */
class Cbor
{
    /** A CBOR byte string (as opposed to a text string). */
    public static function bytes(string $data): array
    {
        return ['bytes' => $data];
    }

    /**
     * A CBOR map; may be nested as a value of another map.
     *
     * @param  list<array{0: int|string, 1: mixed}>  $pairs
     */
    public static function map(array $pairs): array
    {
        $out = self::head(5, count($pairs));

        foreach ($pairs as [$key, $value]) {
            $out .= self::encode($key).self::encode($value);
        }

        return ['encoded' => $out];
    }

    /** The bytes of a finished map. */
    public static function toBinary(array $map): string
    {
        return $map['encoded'];
    }

    private static function encode(mixed $value): string
    {
        return match (true) {
            is_array($value) && isset($value['encoded']) => $value['encoded'],
            is_array($value) && isset($value['bytes']) => self::head(2, strlen($value['bytes'])).$value['bytes'],
            is_int($value) && $value >= 0 => self::head(0, $value),
            is_int($value) => self::head(1, -1 - $value),
            default => self::head(3, strlen($value)).$value,
        };
    }

    private static function head(int $major, int $length): string
    {
        return match (true) {
            $length < 24 => chr(($major << 5) | $length),
            $length < 256 => chr(($major << 5) | 24).chr($length),
            default => chr(($major << 5) | 25).pack('n', $length),
        };
    }
}
