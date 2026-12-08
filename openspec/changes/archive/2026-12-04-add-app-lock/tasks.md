# Tasks

All work is in `frontend/`. Follow `frontend/CLAUDE.md`, including "User data".

## 1. Security core

- [x] 1.1 Add `core/security/pin.ts`: PBKDF2-SHA256 hash with a random salt and 310 000 iterations, plus a constant-time check. Verify specs that the same PIN verifies, a different PIN fails, two hashes of one PIN differ (salt), and the stored object never contains the PIN.
- [x] 1.2 Add `core/security/passkey.ts`: create a credential (keeping the SPKI public key and algorithm), and verify an assertion (challenge, type, origin, UV flag, ES256 DER→raw and RS256 signatures). Verify specs with a WebCrypto-generated key pair building fake assertions: a valid one passes, and a wrong challenge, a missing UV flag or a tampered signature fail.
- [x] 1.3 Add the `AppLock` service (status, the 7-day `unlockedUntil`, failures and `blockedUntil` with doubling up to 15 min, stored under `finance.lock.v1`, re-checked on `visibilitychange`). Verify specs with a fake clock for every "Stays unlocked for a week" and "Wrong PIN delays" scenario, and that a missing key means off.

## 2. UI

- [x] 2.1 Add `features/lock/lock-screen` (Face ID first when a passkey exists, PIN dots, keypad, countdown while blocked), and render it in the app shell instead of the router outlet while locked. Verify specs for "Opening a locked app", "Unlock with the PIN", "Unlock with Face ID" (stubbed `credentials.get`), and that no home content is in the DOM while locked.
- [x] 2.2 Add the "App lock" section in Settings: turn on (PIN twice, with the forgotten-PIN warning), add or remove Face ID (hidden without `PublicKeyCredential`), change the PIN, lock now, and turn off (each confirmed by the PIN or Face ID). Verify specs for every "Turning the lock on" and "Changing or turning off the lock" scenario.

## 3. Integration checks

- [x] 3.1 Run `npm test -- --watch=false` and `npm run build`. Verify both pass with no new warnings.
- [x] 3.2 In a production build at 375×812: with existing data, verify the lock is off and nothing is lost. Turn it on, reload (stays unlocked), move the stored `unlockedUntil` into the past and verify it locks, unlock with the PIN, check the 5-wrong-PIN delay across a reload, and turn it off. In light and dark.
- [x] 3.3 Update the README features and the limits (privacy lock, not encryption; no PIN recovery without Face ID), and verify that they match the app.

## Workflow follow-up

- Review with the user before committing.
- Next, after the move to Azure: `add-account-sign-in` together with `add-backend-sync` (Azure Static Web Apps / App Service authentication, 7-day session).
