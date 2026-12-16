# Device checklist: passkeys and the iPhone PWA

Manual checks that the automated tests can't cover (see "Not verified" in `todo-passkeys-and-pwa.md`).
Run on a real iPhone with Face ID, iOS up to date, against the deployed site. Tick items as you go and note the
iOS version and device model at the bottom. Anything that fails: note what you saw (screenshot if possible).

Hosts: `accounts.avarewase.com` (the installable app, passkey registration), `auth.avarewase.com` (sign-in, where
apps send users).

## 0. Before you start

- [ ] The server work in `todo-passkeys-and-pwa.md` ("Pending on the server") is done: deployed, and
      `PASSKEYS_USER_HANDLE_SECRET` set to the current `APP_KEY`. Write the deployed commit in the result table.
- [ ] Test account with a password, and no passkey yet. Know its membership code and password.
- [ ] If the app was installed from `auth.avarewase.com` earlier, delete it from the Home Screen first.
- [ ] Safari: Settings > Safari > Advanced > Website Data (or just clear data for avarewase.com) so nothing stale is cached.
- [ ] Face ID is enabled for Safari/passkeys (Settings > Face ID & Passcode) and iCloud Keychain is on.

## 1. Install as a PWA

- [ ] Open `https://accounts.avarewase.com` in **Safari** (not an in-app browser). Share > Add to Home Screen.
- [ ] The icon and the name "Ava Rewase" look right on the Home Screen.
- [ ] Open it from the Home Screen: it launches full screen, with no Safari address bar.
- [ ] Opening `auth.avarewase.com` in Safari does **not** offer to install the app.

## 2. Launch images (splash screen)

Portrait iPhones only are expected to work; iPad and landscape are known gaps. (The manifest sets
`orientation: portrait-primary`; iOS ignores it, so a landscape launch is still worth a look.)

- [ ] Force-quit the app, then launch it from the Home Screen: the splash matches the screen size, with no white flash
      or wrong-size image.
- [ ] Repeat with the phone in **dark mode** and again in **light mode** (images exist for both).
- [ ] Rotate to landscape and launch: expect the generic splash (known gap). Note what you see.
- [ ] If an iPad is available, launch there: expect no splash (known gap).
- [ ] After changing any file in `public/icons/`, remember `CACHE_NAME` in `public/sw.js` must be bumped, then
      re-check on an installed app.

## 3. Layout and OTP fixes in the standalone app

- [ ] Content isn't hidden under the notch/Dynamic Island or the Home indicator (safe areas), on every main page.
- [ ] Status bar text is readable over the header (the status bar style is translucent).
- [ ] Keyboard opening on a form doesn't hide the field you're typing in.
- [ ] Login with the password on an account that has MFA: the OTP box accepts the 6 digits, paste from the
      iOS one-time-code suggestion works, and the cursor/boxes behave.
- [ ] Pull-to-refresh and swipe-back don't break navigation or log you out.

## 4. Register a passkey (inside the standalone app)

- [ ] Sign in with the password. The "set up a passkey" popup appears (or go to Account > Passkeys).
- [ ] Add a passkey. If the sign-in is old, it asks for your password first (step-up); enter it.
- [ ] The Face ID prompt appears **inside the PWA** (not a bounce out to Safari) and registration succeeds.
- [ ] The passkey is listed with a name. Rename it; the new name sticks.
- [ ] "Remind me later" hides the popup for 7 days; "Don't ask again" hides it for good (check after a relaunch).

## 5. Sign in with the passkey

- [ ] Log out. On the login page, tapping the passkey button shows Face ID and signs you in.
- [ ] Focus the membership code field: the passkey autofill suggestion appears above the keyboard and works.
- [ ] Sign in from an app redirect (open a connected app that sends you to `auth.avarewase.com`): the passkey
      button is shown there, and after Face ID you land back on the app's consent/return page.
- [ ] Cancel the Face ID prompt (or fail it): a clear message, no stuck spinner, password login still works.
- [ ] An account with MFA required and no authenticator app can sign in with the passkey without an OTP code.
- [ ] An account that **has** MFA enabled also signs in with the passkey without an OTP code (deliberate: a passkey
      counts as two factors).
- [ ] A deactivated account with a valid passkey gets a clear "account inactive" message, not a generic failure.
- [ ] Open `auth.avarewase.com/login` directly (not from an app): the passkey button is hidden.
- [ ] Same passkey works from Safari (not just the standalone app), and vice versa.

## 6. Removing and recovery

- [ ] Delete the passkey from Account > Passkeys: it disappears, and signing in with it no longer works.
- [ ] Register a passkey on a second device and confirm both show up, then remove one.
- [ ] Lost phone: signed in on device B with a passkey, remove that passkey from device A. B is logged out on its next
      request and sees "session ended".
- [ ] Recovery: do a password reset (and separately an MFA reset) for the account. Its passkeys are gone afterwards.
- [ ] Admin: remove a user's passkey from the admin Users page. That user's passkey session ends.
- [ ] Step-up: leave the session idle past the recent-sign-in window, then add a passkey. It asks for the password first.
- [ ] Account switcher: sign in with a passkey, then switch to another remembered account. The second account does not
      inherit the passkey's MFA exemption.

## 6b. Offline, updates and Android

- [ ] Airplane mode, open the installed app: note what you see (expected: a browser error page, as only static assets
      are cached). Decide whether that is acceptable.
- [ ] After a deploy that bumps `CACHE_NAME`, the installed app picks up the new assets without a reinstall.
- [ ] Android + Chrome: install from `accounts.avarewase.com`; check the name ("Ava Rewase"), the maskable icon, that the
      auth host does not offer install, and that passkey registration and sign-in work.

## 7. Arabic and right-to-left

The passkey strings are machine-written, so have a native Arabic reader judge wording, not just layout.

- [ ] Switch the app language to Arabic. The whole page flips to right-to-left.
- [ ] Passkey popup: text aligned right, buttons in the right order, nothing clipped or overlapping, close/dismiss
      control on the correct side.
- [ ] Account > Passkeys card: list, rename field, remove confirmation and password-confirm dialog all read correctly.
- [ ] Login page: passkey button label and error messages read naturally.
- [ ] Mixed text (English passkey names or numbers inside Arabic sentences) displays in a sensible order.
- [ ] Wording reviewed by a native speaker; list corrections for `lang/ar/messages.php` and
      `resources/ts/i18n/locales/ar/`.

## Result

| iOS version | Device | Deployed commit | Date | Tester | Failed items |
| ----------- | ------ | --------------- | ---- | ------ | ------------ |
|             |        |                 |      |        |              |
