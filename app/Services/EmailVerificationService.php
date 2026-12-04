<?php

namespace App\Services;

use App\Models\User;
use App\Notifications\VerifyEmailNotification;

/**
 * Proves a member controls their email address before the SSO reports it as
 * verified (the OIDC `email_verified` claim). Client apps link and create
 * accounts by verified email, so it must never be set without that proof.
 */
class EmailVerificationService
{
    public const LINK_TTL_HOURS = 24;

    public static function hashFor(string $email): string
    {
        return hash('sha256', mb_strtolower(trim($email)));
    }

    /**
     * Send a verification link if the user has an unverified email.
     *
     * @return bool whether a link was sent
     */
    public function send(User $user): bool
    {
        if (empty($user->email) || $user->email_verified_at !== null) {
            return false;
        }

        $user->notify(new VerifyEmailNotification);

        return true;
    }

    /**
     * Mark the email verified if the (already signature-checked) link was
     * issued for the user's current address.
     */
    public function verify(string $uuid, string $hash): bool
    {
        $user = User::where('uuid', $uuid)->first();

        if ($user === null || empty($user->email) || ! hash_equals(self::hashFor($user->email), $hash)) {
            return false;
        }

        if ($user->email_verified_at === null) {
            $user->forceFill(['email_verified_at' => now()])->save();
        }

        return true;
    }
}
