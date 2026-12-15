# To do: passkeys, host split and PWA

Gaps found after the passkey / host-split / iPhone-PWA work. Ordered by how much each could hurt.
Tick an item off when it ships.

## Pending on the server (code is done)

- [ ] Deploy `7189bc0` (rate limit, handle secret, no install on the auth host) to Ar-linux.
- [ ] Set `PASSKEYS_USER_HANDLE_SECRET` in `/var/www/sso/.env` to the **current `APP_KEY` value**
      (not a new random one, or passkeys already registered stop working). Back up `.env` first.
- [ ] On phones that installed the app from `auth.avarewase.com`: remove it and add it again from
      `accounts.avarewase.com`.

## Could break real users

- [ ] **Popup on the OAuth consent screen.** A user mid-login in an app must dismiss "Sign in faster
      next time" before consenting. Skip it on `/oauth/authorize` and show it on the welcome page or
      dashboard instead.

## Security

- [ ] **Adding a passkey needs no re-authentication** (`management_middleware` is empty because the app has
      no password-confirm screen). A hijacked session can add its own passkey and keep access. Add a step-up:
      require the current password or an authenticator code before registering.
- [ ] **Passkeys survive recovery actions.** Admin password reset, MFA reset and
      `CredentialRevocationService::revokeAll` leave passkeys in place; deleting a passkey does not end the
      sessions it created. Decide what each recovery action should remove, and end passkey-created sessions on delete.
- [ ] **No admin view of a user's passkeys.** An admin cannot list or remove them (lost or stolen phone).
- [ ] **No audit trail.** Passkey registered / removed / signed in is not written to `audit_logs`
      (the package fires `PasskeyRegistered`, `PasskeyVerified` and `PasskeyDeleted`; nothing listens).
- [ ] **Passkey sign-in skips the login lockout and the Turnstile captcha.** Probably fine (a guessed passkey is
      worthless) but it is an unreviewed decision. The mobile API (`/api/auth/login`) has no passkey path at all.
- [ ] **Dependencies.** `laravel/passkeys` is pre-1.0 (API may change). `composer audit` reported 12 security
      advisories across 5 packages when it was installed; none reviewed yet.

## Not verified

- [ ] **Real WebAuthn on a phone.** Tests cover the app's wiring, not the Face ID ceremony. Check: relying-party ID
      `avarewase.com` across both hosts, registering on `accounts.` then signing in on `auth.`, and passkeys inside an
      iOS standalone PWA.
- [ ] **iPhone PWA layout fixes, launch images and the OTP box fix** have not been checked on a device.
      Launch images cover portrait iPhones only (no iPad, no landscape).
- [ ] **Arabic text** for the passkey UI is machine-written; review it, and check the popup in right-to-left layout.

## Process and ops

- [ ] **PHP tests are not run in CI.** The workflows are a dependency audit and frontend tests only, and the
      database tests need MySQL, so they skip by default. Add a MySQL service and run `php artisan test`.
- [ ] **Five PHP tests already fail** (also on the commit before the passkey work):
      `AccountSwitchingTest::test_can_switch_between_remembered_accounts`,
      `GapFixesTest::test_mfa_completion_after_deactivation_issues_no_token`,
      `HomeRedirectTest::test_landing_page_after_account_switch_depends_on_target_role`,
      `SessionRevocationTest` (2 tests). At least one is a stale hand-built fingerprint
      (`AccountSwitcher::fingerprint` gained `credentials_revoked_at`).
- [ ] **Server git state.** `/var/www/sso` has uncommitted edits (`docker-compose.yml` network `central_net`, the
      seeder) and `.env` backup files staged in git (`.env.backup-*`, `.env.bak-*`). Unstage the backups so they
      cannot be committed, and decide where the server-specific compose change should live.

## Smaller product gaps

- [ ] Every device is named "iPhone" / "Android" / ...; no way to rename a passkey.
- [ ] Passkey autofill on the login field (conditional UI) is not implemented; only the button works.
- [ ] Each installed PWA keeps its own "Not now" snooze (separate storage), so the popup shows once per app until a
      passkey exists.

## Done

- [x] Passkey endpoints rate limit (own limiter, 60/min per IP instead of 6).
- [x] Dedicated `PASSKEYS_USER_HANDLE_SECRET` setting and docs (server value still to set, see above).
- [x] Auth host no longer offers the app for install.
