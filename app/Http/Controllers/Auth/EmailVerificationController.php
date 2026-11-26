<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\BaseController;
use App\Http\Traits\HandlesInertiaResponses;
use App\Services\EmailVerificationService;
use Illuminate\Http\RedirectResponse;

class EmailVerificationController extends BaseController
{
    use HandlesInertiaResponses;

    public function __construct(
        protected EmailVerificationService $emailVerificationService,
    ) {}

    /**
     * Target of the emailed link. The route's `signed` middleware has already
     * rejected tampered or expired links; the hash ties it to the address the
     * link was sent to. No login is needed: receiving the email is the proof.
     */
    public function verify(string $user, string $hash): RedirectResponse
    {
        return $this->emailVerificationService->verify($user, $hash)
            ? $this->redirectRoute('welcome', __('messages.email_verified'))
            : $this->redirectRoute('welcome', __('messages.email_verification_invalid'), 'error');
    }
}
