<?php

namespace Tests\Support;

/**
 * A minimal software WebAuthn authenticator (ES256, "none" attestation) so the
 * server's registration and sign-in can be tested with real cryptography,
 * instead of mocking the browser away. It is what a phone's Face ID unlock
 * does, minus the biometric: it holds a P-256 key and signs what the relying
 * party asks for.
 */
class SoftwareAuthenticator
{
    public const FLAG_USER_PRESENT = 0x01;

    public const FLAG_USER_VERIFIED = 0x04;

    private const FLAG_ATTESTED_CREDENTIAL = 0x40;

    private \OpenSSLAsymmetricKey $key;

    public string $credentialId;

    private int $signCount = 0;

    public function __construct()
    {
        $key = openssl_pkey_new(['curve_name' => 'prime256v1', 'private_key_type' => OPENSSL_KEYTYPE_EC]);

        if ($key === false) {
            // On Windows PHP cannot find openssl.cnf unless OPENSSL_CONF points at it.
            throw new \RuntimeException('Could not generate a P-256 key: '.openssl_error_string().' (on Windows set OPENSSL_CONF to the openssl.cnf file).');
        }

        $this->key = $key;
        $this->credentialId = random_bytes(32);
    }

    /**
     * The credential the browser would send to POST /user/passkeys.
     *
     * @param  array<string, mixed>  $options  the "options" object from GET /user/passkeys/options
     */
    public function register(array $options, string $origin, ?string $rpId = null, int $flags = self::FLAG_USER_PRESENT | self::FLAG_USER_VERIFIED): array
    {
        $rpId ??= $options['rp']['id'];

        $coseKey = Cbor::toBinary(Cbor::map([
            [1, 2],                    // kty: EC2
            [3, -7],                   // alg: ES256
            [-1, 1],                   // crv: P-256
            [-2, Cbor::bytes($this->coordinate('x'))],
            [-3, Cbor::bytes($this->coordinate('y'))],
        ]));

        $authData = hash('sha256', $rpId, true)
            .chr($flags | self::FLAG_ATTESTED_CREDENTIAL)
            .pack('N', $this->signCount)
            .str_repeat("\0", 16)                    // AAGUID: none
            .pack('n', strlen($this->credentialId))
            .$this->credentialId
            .$coseKey;

        $attestationObject = Cbor::toBinary(Cbor::map([
            ['fmt', 'none'],
            ['attStmt', Cbor::map([])],
            ['authData', Cbor::bytes($authData)],
        ]));

        return [
            'id' => self::b64($this->credentialId),
            'rawId' => self::b64($this->credentialId),
            'type' => 'public-key',
            'response' => [
                'clientDataJSON' => self::b64($this->clientData('webauthn.create', $options['challenge'], $origin)),
                'attestationObject' => self::b64($attestationObject),
                'transports' => ['internal'],
            ],
            'clientExtensionResults' => (object) [],
        ];
    }

    /**
     * The assertion the browser would send to POST /passkeys/login.
     *
     * @param  array<string, mixed>  $options  the "options" object from GET /passkeys/login/options
     */
    public function sign(array $options, string $origin, string $userHandle, ?string $rpId = null, int $flags = self::FLAG_USER_PRESENT | self::FLAG_USER_VERIFIED, bool $tamper = false): array
    {
        $rpId ??= $options['rpId'];
        $authData = hash('sha256', $rpId, true).chr($flags).pack('N', ++$this->signCount);
        $clientData = $this->clientData('webauthn.get', $options['challenge'], $origin);

        openssl_sign($authData.hash('sha256', $clientData, true), $signature, $this->key, OPENSSL_ALGO_SHA256);

        if ($tamper) {
            $signature[strlen($signature) - 1] = chr(ord($signature[strlen($signature) - 1]) ^ 0xFF);
        }

        return [
            'id' => self::b64($this->credentialId),
            'rawId' => self::b64($this->credentialId),
            'type' => 'public-key',
            'response' => [
                'authenticatorData' => self::b64($authData),
                'clientDataJSON' => self::b64($clientData),
                'signature' => self::b64($signature),
                'userHandle' => $userHandle,
            ],
            'clientExtensionResults' => (object) [],
        ];
    }

    private function clientData(string $type, string $challenge, string $origin): string
    {
        return json_encode(['type' => $type, 'challenge' => $challenge, 'origin' => $origin, 'crossOrigin' => false]);
    }

    private function coordinate(string $axis): string
    {
        return openssl_pkey_get_details($this->key)['ec'][$axis];
    }

    public static function b64(string $bytes): string
    {
        return rtrim(strtr(base64_encode($bytes), '+/', '-_'), '=');
    }
}
