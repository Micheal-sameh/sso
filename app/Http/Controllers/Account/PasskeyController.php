<?php

namespace App\Http\Controllers\Account;

use App\Http\Controllers\BaseController;
use App\Http\Middleware\EnsureRecentAuthentication;
use App\Services\PasskeyPromptService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Laravel\Passkeys\Passkey;

/** The parts of passkey management the package does not provide. */
class PasskeyController extends BaseController
{
    public function __construct(
        protected PasskeyPromptService $promptService,
    ) {}

    /** Re-enter the password to unlock adding a passkey from an older session. */
    public function confirmPassword(Request $request): JsonResponse
    {
        $request->validate(['password' => ['required', 'string']]);

        if (! Hash::check($request->string('password')->toString(), Auth::user()->password)) {
            throw ValidationException::withMessages(['password' => __('messages.invalid_credentials')]);
        }

        $request->session()->put(EnsureRecentAuthentication::CONFIRMED_AT, microtime(true));

        return response()->json(['status' => 'confirmed']);
    }

    public function rename(Request $request, Passkey $passkey): JsonResponse
    {
        abort_unless($passkey->user_id === Auth::id(), 403);

        $passkey->update($request->validate(['name' => ['required', 'string', 'max:60']]));

        return response()->json(['id' => $passkey->id, 'name' => $passkey->name]);
    }

    /** "Not now" (a week) or "Don't ask again" on the set-up popup. */
    public function dismissPrompt(Request $request): JsonResponse
    {
        $this->promptService->snooze(Auth::user(), $request->boolean('forever'));

        return response()->json(['status' => 'dismissed']);
    }
}
