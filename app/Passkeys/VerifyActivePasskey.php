<?php

namespace App\Passkeys;

use Laravel\Passkeys\Actions\VerifyPasskey;
use Laravel\Passkeys\Exceptions\InvalidPasskeyException;
use Laravel\Passkeys\Passkey;
use Webauthn\PublicKeyCredential;

/**
 * The package assumes every passkey still has an owner. Ours can lose it
 * (users are soft-deleted), which would otherwise surface as a 500 after the
 * signature was already checked; refuse such a passkey up front instead.
 */
class VerifyActivePasskey extends VerifyPasskey
{
    public function getPasskey(PublicKeyCredential $credential, bool $lock = false): Passkey
    {
        $passkey = parent::getPasskey($credential, $lock);

        if ($passkey->user === null) {
            throw InvalidPasskeyException::make(__('Passkey not recognized. It may have been removed from your account.'));
        }

        return $passkey;
    }
}
