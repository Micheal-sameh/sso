<?php

namespace App\Http\Responses;

use App\Http\Middleware\EnsureMfaEnabled;
use App\Models\User;
use App\Services\AccountSwitcher;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Laravel\Passkeys\Contracts\PasskeyLoginResponse as PasskeyLoginResponseContract;

/**
 * What happens once a passkey assertion has signed the user in.
 *
 * A passkey is two factors in one (the device, plus the biometric/PIN that
 * unlocks it), so it replaces both the password and the authenticator-app
 * code. The session is marked so the "MFA required" check accepts it.
 */
class PasskeyLoginResponse implements PasskeyLoginResponseContract
{
    public function __construct(
        protected AccountSwitcher $accountSwitcher,
    ) {}

    public function toResponse($request)
    {
        /** @var Request $request */
        $user = Auth::user();

        if ($user instanceof User) {
            // A half-finished password login must not linger beside the passkey one.
            $request->session()->forget(['mfa_pending', 'mfa_user_id', 'mfa_remember', 'mfa_started_at', 'mfa_attempts']);
            $request->session()->put(EnsureMfaEnabled::PASSKEY_SESSION_KEY, $user->id);
            $this->accountSwitcher->remember($user);
        }

        $request->session()->flash('flash', [
            'type' => 'success',
            'message' => __('messages.welcome_back', ['name' => $user?->name]),
        ]);

        // Back to the app's /oauth/authorize request when there is one.
        $target = redirect()->intended(route($user instanceof User ? $user->homeRoute() : 'welcome'));

        if ($request->wantsJson()) {
            return new JsonResponse(['redirect' => $target->getTargetUrl()]);
        }

        return $target;
    }
}
