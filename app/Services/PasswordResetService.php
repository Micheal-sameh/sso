<?php

namespace App\Services;

use App\Exceptions\Auth\OAuthClientException;
use App\Exceptions\Auth\PasswordResetException;
use App\Models\User;
use App\Repositories\Contracts\PasswordResetLinkTokenRepositoryContract;
use App\Repositories\Eloquent\UserRepository;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Password;
use Laravel\Passport\ClientRepository;

class PasswordResetService
{
    public function __construct(
        protected UserRepository $userRepository,
        protected ClientRepository $clientRepository,
        protected PasswordResetLinkTokenRepositoryContract $passwordResetLinkTokenRepository,
        protected CredentialRevocationService $credentialRevocationService,
    ) {}

    /**
     * Send a password reset email to the given address.
     *
     * @return string The Password broker status constant (e.g. Password::RESET_LINK_SENT).
     */
    public function sendResetLink(string $email): string
    {
        return Password::sendResetLink(['email' => $email]);
    }

    /**
     * Complete a password reset using a token issued via sendResetLink().
     *
     * @throws PasswordResetException
     */
    public function reset(string $token, string $email, string $password): void
    {
        $status = Password::reset(
            ['token' => $token, 'email' => $email, 'password' => $password, 'password_confirmation' => $password],
            function (User $user, string $password): void {
                $user->forceFill(['password' => $password])->save();
                $this->credentialRevocationService->revokeAll($user, removePasskeys: true);
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw new PasswordResetException(__($status));
        }
    }

    /**
     * Issue a one-time reset link for the given user, without emailing it, for
     * the admin to relay via another channel (e.g. WhatsApp). Unlike
     * sendResetLink(), this isn't keyed by email, so it works for users who
     * have none on file.
     */
    public function generateResetLink(User $user): string
    {
        $token = $this->passwordResetLinkTokenRepository->create($user);

        return route('password.reset.link', ['token' => $token->token]);
    }

    /**
     * Complete a password reset using a token issued via generateResetLink().
     *
     * @throws PasswordResetException
     */
    public function resetViaLink(string $token, string $password): void
    {
        $record = $this->passwordResetLinkTokenRepository->findValid($token);

        // Claim the link before acting on it, so it works exactly once; a link
        // for a since-deleted user is simply invalid.
        if ($record === null || $record->user === null || ! $this->passwordResetLinkTokenRepository->markUsed($record)) {
            throw new PasswordResetException(__('messages.reset_link_invalid'));
        }

        $record->user->forceFill(['password' => $password])->save();
        $this->credentialRevocationService->revokeAll($record->user, removePasskeys: true);
    }

    /**
     * Send a reset link on behalf of a registered OAuth client, authenticating
     * the client via its id/secret rather than a user session or bearer token.
     *
     * @throws OAuthClientException
     */
    public function sendResetLinkForClient(string $clientId, string $clientSecret, ?string $email, ?string $membershipCode): void
    {
        $client = $this->clientRepository->find($clientId);

        if ($client === null || $client->revoked || ! Hash::check($clientSecret, $client->secret)) {
            throw new OAuthClientException(__('messages.invalid_client_credentials'));
        }

        // An email goes straight to the broker, which looks the user up itself and
        // does nothing for an unknown address; a membership code needs its email first.
        $userEmail = $email ?? $this->userRepository->findEmailByMembershipCode((string) $membershipCode);

        // Silently succeed for unknown users / users without an email so a
        // client can't enumerate accounts through this endpoint (the broker's
        // status, e.g. INVALID_USER or THROTTLED, is deliberately not returned).
        if ($userEmail === null) {
            return;
        }

        $this->sendResetLink($userEmail);
    }
}
