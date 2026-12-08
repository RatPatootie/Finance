# Proposal

## Why

The app holds personal finances, and anyone who picks up the unlocked phone can open it. The user wants a secure sign-in that doesn't get in the way: once unlocked, the app should stay open for a week. Records live only on the device and the backend is still a template, so this step is a lock on the device. A server account comes later, together with sync (`add-account-sign-in`).

## What Changes

Frontend only. Doesn't touch stored financial data. The lock's own settings are kept per device, outside the synced records.

- **App lock in Settings, off by default**, so nothing changes for current users until they turn it on.
  - **Turning it on:** the user sets a PIN (4–6 digits, typed twice on the keypad).
  - **Face ID / Touch ID (optional):** a passkey on the device, used instead of the PIN when the device supports it.
- **Lock screen.** While locked, the app shows only a lock screen. Unlocking takes Face ID / Touch ID (offered first) or the PIN.
- **Stays unlocked for 7 days** after a successful unlock on that device. "Lock now" in Settings locks it straight away.
- **Wrong PINs:** after 5 wrong tries the PIN is blocked for 30 seconds, and the wait doubles with each further wrong try, up to 15 minutes. Face ID still works during the wait.
- **The PIN is never stored.** Only a salted PBKDF2-SHA256 hash (WebCrypto) is kept. A Face ID unlock is checked against the passkey's public key, so it can't be faked by calling the success path.
- **Turning the lock off or changing the PIN** asks for the current PIN or Face ID first.

Limits to accept during review:

- This is a privacy lock, not encryption. The records stay readable to someone who opens the browser's developer tools on an unlocked computer. Encryption at rest would be a separate, much larger change.
- If the PIN is forgotten and no Face ID was added, nobody can reset it. The only way back is clearing the site's data in the browser, which deletes the records on that device. Setup says so and recommends adding Face ID.

## Capabilities

### New Capabilities
- `app-lock`: turning the lock on and off, the lock screen, PIN and Face ID unlock, the 7-day unlocked period, and wrong-PIN delays.

### Modified Capabilities
None.

## Impact

- **New code:**
  - `core/security/` (PIN hashing, passkey create and verify, lock state with the 7-day expiry);
  - `features/lock/lock-screen`;
  - an "App lock" section in Settings;
  - specs.
- **Changed code:** the app shell shows the lock screen instead of the router outlet while locked.
- **Storage:** lock config and the unlocked-until time go in `localStorage` under one key. No Dexie change, nothing synced.
- **Hosting:** passkeys need HTTPS, which the current host and the planned move to Azure Static Web Apps both provide. `localhost` works for development. A passkey is tied to the site's domain, so after moving to a new domain each device adds Face ID again; the PIN keeps working.
- **Bundle:** the lock screen is small and is needed before anything else, so it is eager. No new dependencies.
