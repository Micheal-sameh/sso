<?php

use App\Http\Controllers\Account\ConnectedAppsController;
use App\Http\Controllers\Account\MfaSettingsController;
use App\Http\Controllers\Account\MyAppsController;
use App\Http\Controllers\Account\PasskeyController;
use App\Http\Controllers\Account\PasswordController;
use App\Http\Controllers\Account\ProfileController;
use App\Http\Controllers\Admin\BirthdayController;
use App\Http\Controllers\Admin\BirthdayTemplateController;
use App\Http\Controllers\Admin\ClientController;
use App\Http\Controllers\Admin\FamilyController;
use App\Http\Controllers\Admin\GroupController;
use App\Http\Controllers\Admin\ServiceController;
use App\Http\Controllers\Admin\StageController;
use App\Http\Controllers\Admin\TokenController;
use App\Http\Controllers\Admin\UserController;
use App\Http\Controllers\Admin\UserSecurityController;
use App\Http\Controllers\Auth\AccountSwitchController;
use App\Http\Controllers\Auth\EmailVerificationController;
use App\Http\Controllers\Auth\ForgotPasswordController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\LogoutController;
use App\Http\Controllers\Auth\MfaController;
use App\Http\Controllers\Auth\ResetPasswordController;
use App\Http\Controllers\AvatarUploadController;
use App\Http\Controllers\LocaleController;
use App\Http\Controllers\WelcomeController;
use App\Http\Controllers\OAuth\ApproveAuthorizationController;
use App\Http\Controllers\OAuth\AuthorizationController;
use App\Http\Controllers\OAuth\DenyAuthorizationController;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// Plain users land here after login; mfa.required lets guests through but sends
// signed-in users without MFA to the setup page.
Route::get('/', WelcomeController::class)->middleware('mfa.required')->name('welcome');
Route::get('/about', fn () => Inertia::render('About'))->name('about');

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'showLogin'])->name('login');
    Route::post('/login', [LoginController::class, 'login'])->middleware(['honeypot', 'throttle:login']);

    Route::get('/forgot-password', [ForgotPasswordController::class, 'show'])->name('password.request');
    Route::post('/forgot-password', [ForgotPasswordController::class, 'send'])->middleware(['honeypot', 'throttle:sensitive'])->name('password.email');
    Route::get('/reset-password/{token}', [ResetPasswordController::class, 'show'])->name('password.reset');
    Route::post('/reset-password', [ResetPasswordController::class, 'reset'])->middleware(['honeypot', 'throttle:sensitive'])->name('password.update');
});

Route::post('/locale/{locale}', [LocaleController::class, 'update'])->name('locale.update');

Route::post('/accounts/add', [AccountSwitchController::class, 'add'])->middleware('throttle:30,1')->name('accounts.add');
Route::post('/accounts/switch', [AccountSwitchController::class, 'switch'])->middleware('throttle:30,1')->name('accounts.switch');

Route::get('/avatar-upload/{token}', [AvatarUploadController::class, 'show'])->name('avatar-upload.show');
Route::post('/avatar-upload/{token}', [AvatarUploadController::class, 'update'])->middleware('throttle:sensitive')->name('avatar-upload.update');
Route::delete('/avatar-upload/{token}', [AvatarUploadController::class, 'destroy'])->middleware('throttle:sensitive')->name('avatar-upload.destroy');

Route::get('/email/verify/{user}/{hash}', [EmailVerificationController::class, 'verify'])
    ->middleware(['signed', 'throttle:sensitive'])
    ->name('email.verify');

Route::get('/reset-password/link/{token}',[ResetPasswordController::class, 'showLink'])->name('password.reset.link');
Route::post('/reset-password/link/{token}', [ResetPasswordController::class, 'resetLink'])->middleware(['honeypot', 'throttle:sensitive'])->name('password.reset.link.update');

Route::middleware('mfa.pending')->group(function () {
    Route::get('/mfa', [MfaController::class, 'showMfa'])->name('mfa.show');
    Route::post('/mfa', [MfaController::class, 'verify'])->middleware('throttle:mfa')->name('mfa.verify');
    Route::post('/mfa/resend', [MfaController::class, 'resend'])->middleware('throttle:mfa')->name('mfa.resend');
});

Route::middleware('auth')->group(function () {
    Route::post('/logout', [LogoutController::class, 'logout'])->name('logout');

    // Plain "user" accounts exist only to authenticate into other apps via
    // OAuth (oauth/authorize sits in its own middleware group below) — they
    // have no business in this app's own dashboard, so everything past this
    // point requires an admin/secretary/superadmin role.
    //
    // MFA setup is the exception: when MFA is required, a plain user coming
    // from another app's OAuth flow is sent here to enrol, so it must stay
    // reachable without the dashboard role (and then send them back).
    Route::prefix('account/passkeys')->name('account.passkeys.')->group(function () {
        Route::post('/confirm-password', [PasskeyController::class, 'confirmPassword'])->middleware('throttle:passkey-confirm')->name('confirm-password');
        Route::patch('/{passkey}', [PasskeyController::class, 'rename'])->name('rename');
        Route::post('/prompt/dismiss', [PasskeyController::class, 'dismissPrompt'])->name('prompt.dismiss');
    });

    Route::prefix('account')->name('account.')->group(function () {
        Route::get('/mfa', [MfaSettingsController::class, 'show'])->name('mfa');
        Route::post('/mfa/enable', [MfaSettingsController::class, 'enable'])->name('mfa.enable');
        Route::post('/mfa/confirm', [MfaSettingsController::class, 'confirmEnable'])->middleware('throttle:mfa')->name('mfa.confirm');
        Route::post('/mfa/disable', [MfaSettingsController::class, 'disable'])->middleware('throttle:mfa')->name('mfa.disable');

        // The Identity page and password change are the user's own data, so plain "user"
        // accounts reach them too (the mobile Identity tab).
        Route::middleware('mfa.required')->group(function () {
            Route::get('/', [ProfileController::class, 'show'])->name('show');
            Route::post('/password', [PasswordController::class, 'update'])->middleware('throttle:mfa')->name('password.update');
        });
    });

    Route::middleware('dashboard')->group(function () {
        Route::middleware('mfa.required')->group(function () {
            Route::prefix('account')->name('account.')->group(function () {
                Route::get('/my-apps', [MyAppsController::class, 'index'])->name('my-apps');
                Route::get('/apps', [ConnectedAppsController::class, 'index'])->name('apps');
                Route::delete('/apps/{tokenId}', [ConnectedAppsController::class, 'revoke'])->name('apps.revoke');
            });


            Route::middleware('superadmin')->prefix('admin')->name('admin.')->group(function () {
            Route::get('/birthdays', [BirthdayController::class, 'index'])->name('birthdays.index');
            Route::get('/birthday-templates', [BirthdayTemplateController::class, 'index'])->name('birthday-templates.index');
            Route::post('/birthday-templates', [BirthdayTemplateController::class, 'store'])->name('birthday-templates.store');
            Route::put('/birthday-templates/{birthdayTemplate}', [BirthdayTemplateController::class, 'update'])->name('birthday-templates.update');
            Route::delete('/birthday-templates/{birthdayTemplate}', [BirthdayTemplateController::class, 'destroy'])->name('birthday-templates.destroy');

            Route::get('/users', [UserController::class, 'index'])->name('users.index');
            Route::get('/users/create', [UserController::class, 'create'])->name('users.create');
            Route::get('/admins', [UserController::class, 'admins'])->name('admins.index');
            Route::post('/users', [UserController::class, 'store'])->name('users.store');
            Route::post('/users/bulk-status', [UserController::class, 'bulkStatus'])->name('users.bulk-status');
            Route::get('/users/{user}', [UserController::class, 'show'])->name('users.show');
            Route::get('/users/{user}/edit', [UserController::class, 'edit'])->name('users.edit');
            Route::put('/users/{user}', [UserController::class, 'update'])->name('users.update');
            Route::patch('/users/{user}/toggle', [UserController::class, 'toggleActive'])->name('users.toggle');
            Route::patch('/users/{user}/toggle-requires-data-update', [UserController::class, 'toggleRequiresDataUpdate'])
                ->name('users.toggle-requires-data-update');
            Route::patch('/users/{user}/toggle-admin-access', [UserController::class, 'toggleAdminAccess'])
                ->middleware('can:manage admin access')
                ->name('users.toggle-admin-access');
            Route::post('/users/{user}/client-access/{client}', [UserController::class, 'grantClientAccess'])
                ->name('users.client-access.grant');
            Route::delete('/users/{user}/client-access/{client}', [UserController::class, 'revokeClientAccess'])
                ->name('users.client-access.revoke');
            Route::post('/users/{user}/reset-link', [UserSecurityController::class, 'generateResetLink'])->name('users.reset-link');
            Route::post('/users/{user}/unlock-login', [UserSecurityController::class, 'unlockLogin'])->name('users.unlock-login');
            Route::post('/users/{user}/verification-email', [UserSecurityController::class, 'sendVerificationEmail'])
                ->middleware('throttle:sensitive')
                ->name('users.verification-email');
            Route::post('/users/{user}/mfa/reset', [UserSecurityController::class, 'resetMfa'])->name('users.mfa.reset');
            Route::put('/users/{user}/mfa/method', [UserSecurityController::class, 'setMfaMethod'])->name('users.mfa.method');
            Route::delete('/users/{user}/passkeys/{passkey}', [UserSecurityController::class, 'removePasskey'])->name('users.passkeys.remove');
            Route::post('/users/{user}/avatar-upload-link', [UserController::class, 'generateAvatarUploadLink'])
                ->name('users.avatar-upload-link');
            Route::delete('/users/{user}/avatar', [UserController::class, 'removeAvatar'])->name('users.avatar.destroy');
            Route::post('/users/{user}/groups/{group}', [UserController::class, 'attachGroup'])->name('users.groups.attach');
            Route::delete('/users/{user}/groups/{group}', [UserController::class, 'detachGroup'])->name('users.groups.detach');

            Route::get('/clients', [ClientController::class, 'index'])->middleware('can:manage admin access')->name('clients.index');
            Route::post('/clients', [ClientController::class, 'store'])->middleware('can:manage admin access')->name('clients.store');
            Route::put('/clients/{client}', [ClientController::class, 'update'])->middleware('can:manage admin access')->name('clients.update');
            Route::delete('/clients/{client}', [ClientController::class, 'destroy'])->middleware('can:manage admin access')->name('clients.destroy');

            Route::get('/tokens', [TokenController::class, 'index'])->middleware('can:manage admin access')->name('tokens.index');
            Route::delete('/tokens/{token}', [TokenController::class, 'revoke'])->middleware('can:manage admin access')->name('tokens.revoke');

            Route::get('/stages', [StageController::class, 'index'])->name('stages.index');
            Route::post('/stages', [StageController::class, 'store'])->name('stages.store');
            Route::put('/stages/{stage}', [StageController::class, 'update'])->name('stages.update');
            Route::delete('/stages/{stage}', [StageController::class, 'destroy'])->name('stages.destroy');

            Route::get('/groups', [GroupController::class, 'index'])->name('groups.index');
            Route::get('/groups/{group}', [GroupController::class, 'show'])->name('groups.show');
            Route::post('/groups', [GroupController::class, 'store'])->name('groups.store');
            Route::put('/groups/{group}', [GroupController::class, 'update'])->name('groups.update');
            Route::delete('/groups/{group}', [GroupController::class, 'destroy'])->name('groups.destroy');

            Route::get('/services', [ServiceController::class, 'index'])->name('services.index');
            Route::get('/services/{service}', [ServiceController::class, 'show'])->name('services.show');
            Route::post('/services', [ServiceController::class, 'store'])->name('services.store');
            Route::put('/services/{service}', [ServiceController::class, 'update'])->name('services.update');
            Route::delete('/services/{service}', [ServiceController::class, 'destroy'])->name('services.destroy');
            Route::put('/users/{user}/services/{service}', [ServiceController::class, 'assign'])->name('users.services.assign');
            Route::delete('/users/{user}/services/{service}', [ServiceController::class, 'unassign'])->name('users.services.unassign');

            Route::get('/families', [FamilyController::class, 'index'])->name('families.index');
            Route::get('/families/{family}', [FamilyController::class, 'show'])->name('families.show');
            Route::post('/families', [FamilyController::class, 'store'])->name('families.store');
            Route::delete('/families/{family}', [FamilyController::class, 'destroy'])->name('families.destroy');
            Route::post('/families/{family}/members', [FamilyController::class, 'addMember'])->name('families.members.add');
            Route::delete('/families/{family}/members/{user}', [FamilyController::class, 'removeMember'])->name('families.members.remove');
            Route::post('/families/require-data-update', [FamilyController::class, 'requireDataUpdateAll'])->name('families.require-data-update.all');
            Route::post('/families/{family}/require-data-update', [FamilyController::class, 'requireDataUpdateForFamily'])->name('families.require-data-update.one');
            });
        });
    });
});

Route::middleware(['web', 'mfa.required'])->group(function () {
    Route::get('/oauth/authorize', [AuthorizationController::class, 'authorize'])->name('oauth.authorize');
    Route::post('/oauth/authorize', [ApproveAuthorizationController::class, 'approve'])->name('oauth.authorize.approve');
    Route::delete('/oauth/authorize', [DenyAuthorizationController::class, 'deny'])->name('oauth.authorize.deny');
});
