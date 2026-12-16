# To do: passkeys, host split and PWA

Gaps found after the passkey / host-split / iPhone-PWA work. Ordered by how much each could hurt.
Tick an item off when it ships.

## Pending on the server (code is done)

- [ ] Deploy everything after `0e96aa7` (commits `7189bc0` onward plus this batch) to Ar-linux (no new migrations).

- [ ] Set `PASSKEYS_USER_HANDLE_SECRET` in `/var/www/sso/.env` to the **current `APP_KEY` value**
      (not a new random one, or passkeys already registered stop working). Back up `.env` first.
- [ ] On phones that installed the app from `auth.avarewase.com`: remove it and add it again from
      `accounts.avarewase.com`.

## Could break real users

_(nothing open)_

## Security

- [x] **Passkey sign-in skips the login lockout.** Decided: intended, since a passkey can't be guessed. Documented on
      `LoginAttemptLimiter` and covered by `PasskeyCeremonyTest`.
- [ ] **Passkey sign-in also skips the Turnstile captcha.** Same reasoning probably applies, but still unreviewed.
      The mobile API (`/api/auth/login`) has no passkey path at all.
- [ ] **Dependencies.** `laravel/passkeys` is pre-1.0 (API may change). `composer audit` and `npm audit` are clean now;
      re-check on each upgrade.

## Not verified

Step-by-step: [device-checklist-passkeys-pwa.md](device-checklist-passkeys-pwa.md).

- [ ] **Real WebAuthn on a phone.** Tests run a software authenticator through the real ceremony (register on
      `accounts.`, sign in on `auth.`, forged/replayed/wrong-origin all refused), but not Face ID itself. Check
      passkeys inside an iOS standalone PWA.
- [ ] **iPhone PWA layout fixes, launch images and the OTP box fix** have not been checked on a device.
      Launch images cover portrait iPhones only (no iPad, no landscape).
- [ ] **Arabic text** for the passkey UI is machine-written; review it, and check the popup in right-to-left layout.

## Process and ops

- [ ] **Service worker cache version is manual.** `CACHE_NAME` in `public/sw.js` (`avarewase-static-v2`) must be bumped
      whenever a file under `public/icons/` changes (app icons, launch images): those names are stable and served
      cache-first, so installed PWAs keep the old files otherwise. `/build/` is hashed and needs no bump. Could be
      removed by serving `/icons/` stale-while-revalidate like `/images/`.

- [ ] **Server git state.** `/var/www/sso` has uncommitted edits (`docker-compose.yml` network `central_net`, the
      seeder) and `.env` backup files staged in git (`.env.backup-*`, `.env.bak-*`). Unstage the backups so they
      cannot be committed, and decide where the server-specific compose change should live.
- [ ] `AuditFixesTest` avatar tests (2) fail on Windows only (temp-file handling); check they pass in CI on Linux.


## Done

- [x] Passkey endpoints rate limit (own limiter, 60/min per IP instead of 6).
- [x] Dedicated `PASSKEYS_USER_HANDLE_SECRET` setting and docs; blank value falls back to `APP_KEY` (server value still to set).
- [x] Auth host no longer offers the app for install.
- [x] Popup skipped on the consent screen and MFA page; snooze stored server-side per user.
- [x] Adding a passkey needs a recent sign-in or the password (step-up); removing is never gated.
- [x] Recovery (password reset, MFA reset, default-credential check) removes passkeys; deleting a passkey ends its sessions.
- [x] Admin can list and remove a user's passkeys.
- [x] Passkey registered / signed in / removed are written to `audit_logs`.
- [x] Rename a passkey; passkey autofill on the login field.
- [x] Passkey of a deleted account is refused instead of a 500; sign-in clears a half-finished password login.
- [x] Real-crypto ceremony tests; PHP tests run in CI (`php-tests.yml`); the five old failing tests fixed.
