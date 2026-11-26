<?php

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ConnectedAppsController;
use App\Http\Controllers\Api\PasswordResetController;
use App\Http\Controllers\Api\ProfileController;
use App\Http\Controllers\Api\SecurityController;
use App\Http\Controllers\OAuth\OdooTokenValidationController;
use App\Http\Controllers\OAuth\UserinfoController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth:api', 'scopes:openid'])->get('/userinfo', [UserinfoController::class, 'me']);

// Odoo's auth_oauth module calls its "Validation Endpoint" with the access
// token as a query parameter, not an Authorization header — see the
// controller for details. Throttled since it's an unauthenticated GET.
Route::middleware('throttle:per-second')->get('/oauth/odoo/validate', [OdooTokenValidationController::class, 'validate']);

// Server-to-server: registered OAuth clients authenticate with client_id/client_secret
// (no bearer token) to request a password reset email be sent to one of their users.
Route::post('/password/forgot', [PasswordResetController::class, 'forgot'])->middleware('throttle:sensitive');

// Server-to-server: registered OAuth clients create/update users (with stage and groups).
Route::post('/external/users/sync', [\App\Http\Controllers\Api\ExternalUserSyncController::class, 'sync'])->middleware('throttle:120,1');

// First-party mobile app ("Avarewase Passport"): direct membership_code/password
// login against this SSO's own API, no OAuth consent screen involved.
Route::post('/auth/login', [AuthController::class, 'login'])->middleware('throttle:login');
Route::post('/auth/mfa/verify', [AuthController::class, 'verifyMfa'])->middleware('throttle:mfa');

// Account management is for this SSO's own apps only: a third-party OAuth
// client's token (consented for openid/profile/email) must not reach it.
Route::middleware(['auth:api', 'first-party'])->group(function () {
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    Route::get('/security', [SecurityController::class, 'show']);
    Route::post('/security/mfa/enable', [SecurityController::class, 'mfaEnable']);
    // Code-checking routes share the web twins' throttle:mfa limiter, so a
    // stolen token can't brute-force the TOTP code or the current password.
    Route::post('/security/mfa/confirm', [SecurityController::class, 'mfaConfirm'])->middleware('throttle:mfa');
    Route::post('/security/mfa/disable', [SecurityController::class, 'mfaDisable'])->middleware('throttle:mfa');

    Route::middleware('mfa.required')->group(function () {
        Route::get('/me', [ProfileController::class, 'me']);
        Route::post('/security/password', [SecurityController::class, 'updatePassword'])->middleware('throttle:mfa');
        Route::get('/connected-apps', [ConnectedAppsController::class, 'index']);
        Route::delete('/connected-apps/{tokenId}', [ConnectedAppsController::class, 'revoke']);
    });
});
