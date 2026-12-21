<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\BaseController;
use App\Http\Requests\MfaVerifyRequest;
use App\Http\Traits\HandlesInertiaResponses;
use App\Services\MfaService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Auth;
use Inertia\Response;

class MfaSettingsController extends BaseController
{
    use HandlesInertiaResponses;

    public function __construct(
        protected MfaService $mfaService,
    ) {}

    public function show(): Response
    {
        return $this->inertia('Account/Mfa', $this->mfaService->getSetupData(Auth::user()) + [
            'method' => Auth::user()->mfaMethod()->value,
            'emailHint' => Auth::user()->usesEmailMfa() ? Auth::user()->email : null,
            'passkeys' => $this->passkeys(),
        ]);
    }

    /** @return list<array{id: int, name: string, last_used_at: ?string, created_at: ?string}> */
    private function passkeys(): array
    {
        return Auth::user()->passkeys()
            ->latest()
            ->get(['id', 'name', 'last_used_at', 'created_at'])
            ->map(fn ($passkey) => [
                'id' => $passkey->id,
                'name' => $passkey->name,
                'last_used_at' => $passkey->last_used_at?->toIso8601String(),
                'created_at' => $passkey->created_at?->toIso8601String(),
            ])
            ->all();
    }

    public function enable(): RedirectResponse
    {
        // An email-method account is protected without an app; nothing to enrol.
        abort_if(Auth::user()->usesEmailMfa(), 403);

        session(['mfa_setup_secret' => $this->mfaService->generateSecret()]);

        return $this->redirectRoute('account.mfa');
    }

    public function confirmEnable(MfaVerifyRequest $request): RedirectResponse
    {
        $this->mfaService->enableMfa(Auth::user(), session('mfa_setup_secret'), $request->string('code')->toString());

        session()->forget('mfa_setup_secret');

        return $this->redirectIntended('account.mfa', __('messages.mfa_enabled'));
    }

    public function disable(MfaVerifyRequest $request): RedirectResponse
    {
        $this->mfaService->disableMfa(Auth::user(), $request->string('code')->toString());

        return $this->redirectRoute('account.mfa', __('messages.mfa_disabled'));
    }
}
