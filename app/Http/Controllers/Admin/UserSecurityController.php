<?php

namespace App\Http\Controllers\Admin;

use App\Enums\MfaMethod;
use App\Http\Controllers\BaseController;
use App\Http\Traits\HandlesInertiaResponses;
use App\Models\User;
use App\Services\EmailVerificationService;
use App\Services\LoginAttemptLimiter;
use App\Services\MfaService;
use App\Services\PasswordResetService;
use App\Services\UserService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Laravel\Passkeys\Actions\DeletePasskey;
use Laravel\Passkeys\Passkey;

/**
 * Admin actions on a user's sign-in security: password reset links,
 * email verification, login lockouts and MFA.
 */
class UserSecurityController extends BaseController
{
    use HandlesInertiaResponses;

    public function __construct(
        protected UserService $userService,
        protected PasswordResetService $passwordResetService,
        protected MfaService $mfaService,
        protected LoginAttemptLimiter $loginAttemptLimiter,
        protected EmailVerificationService $emailVerificationService,
    ) {}

    public function generateResetLink(User $user): JsonResponse
    {
        $this->authorize('manage', $user);

        return response()->json(['link' => $this->passwordResetService->generateResetLink($user)]);
    }

    public function sendVerificationEmail(User $user): RedirectResponse
    {
        $this->authorize('manage', $user);

        return $this->emailVerificationService->send($user)
            ? $this->redirectBack(__('messages.verification_email_sent', ['name' => $user->name]), 'success')
            : $this->redirectBack(__('messages.verification_email_not_needed'), 'error');
    }

    public function unlockLogin(User $user): RedirectResponse
    {
        $this->authorize('manage', $user);
        $this->loginAttemptLimiter->clearAll($user->membership_code);

        return $this->redirectBack(__('messages.login_unlocked', ['name' => $user->name]), 'success');
    }

    /** Remove one of the user's passkeys (lost or stolen phone). Sessions it created end on their next request. */
    public function removePasskey(User $user, Passkey $passkey): RedirectResponse
    {
        $this->authorize('manage', $user);
        abort_unless($passkey->user_id === $user->id, 404);

        app(DeletePasskey::class)($user, $passkey);

        return $this->redirectBack(__('messages.passkey_removed_for_user', ['name' => $user->name]), 'success');
    }

    /** Choose how the user proves their second factor: authenticator app, email code, or back to the default. */
    public function setMfaMethod(User $user, Request $request): RedirectResponse
    {
        $this->authorize('manage', $user);

        $method = $request->validate([
            'method' => ['nullable', Rule::enum(MfaMethod::class)],
        ])['method'] ?? null;

        if ($method === MfaMethod::Email->value && (! $user->email || $user->email_verified_at === null)) {
            return $this->redirectBack(__('messages.mfa_email_needs_verified_email', ['name' => $user->name]), 'error');
        }

        $user->forceFill(['mfa_method' => $method])->save();

        return $this->redirectBack(__('messages.mfa_method_set', ['name' => $user->name]), 'success');
    }

    public function resetMfa(User $user): RedirectResponse
    {
        $this->authorize('manage', $user);
        $this->mfaService->resetMfa($user);

        // MFA is reset when the second factor is lost or compromised; whoever
        // held it may already be signed in, so end every existing session too.
        $this->userService->revokeAllCredentials($user);

        return $this->redirectBack(__('messages.mfa_reset_for_user', ['name' => $user->name]), 'success');
    }
}
