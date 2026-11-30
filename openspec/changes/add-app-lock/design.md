# Design

## Context

- The app is an offline PWA: records live in IndexedDB on the device, and there's no backend auth yet.
- The app shell renders `<router-outlet />`. Settings is a lazy route with keypad sheets.
- iPhone Safari supports WebCrypto (PBKDF2, ECDSA/RSA verify) and platform passkeys (WebAuthn with Face ID / Touch ID) over HTTPS.

## Goals / Non-Goals

**Goals:**
- A device lock that is hard to bypass from the UI.
- Stays unlocked for 7 days per device.
- No server needed.

**Non-Goals:**
- Encrypting the IndexedDB data.
- Server accounts and sessions (that's `add-account-sign-in`, with sync).
- Recovering a forgotten PIN.

## Decisions

1. **Storage: one `localStorage` key, `finance.lock.v1`.**
   - Contents: `{ pin: { salt, iterations, hash }, passkey?: { credentialId, publicKeySpki, alg }, unlockedUntil, failures, blockedUntil }`.
   - It is per device and never synced. Losing it only turns the lock off; it never touches records.
   - *Alternative:* a field on the synced settings row. Rejected, because a lock belongs to one device.
2. **PIN hashing.**
   - WebCrypto PBKDF2-SHA256, 310 000 iterations, a 16-byte random salt and a 32-byte output.
   - The comparison is constant-time over the bytes.
   - Hashing takes about 100–300 ms on a phone, which is acceptable for an unlock.
3. **Passkey.**
   - `navigator.credentials.create` with `authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' }`, `pubKeyCredParams` ES256 then RS256, and `rp.id` = the current host.
   - The public key is kept from `response.getPublicKey()` (SPKI), together with `getPublicKeyAlgorithm()`.
   - **Unlock:** `credentials.get` with a fresh random challenge and `allowCredentials` = the stored id.
   - **Verification:** check that `clientDataJSON.challenge` matches, `type === 'webauthn.get'`, the origin matches, and the UV flag is set in `authenticatorData`. Then verify the signature over `authenticatorData || SHA-256(clientDataJSON)` with WebCrypto, converting ECDSA from DER to raw r‖s.
   - This makes a Face ID unlock depend on a real signature, not just a resolved promise.
4. **Lock state.**
   - `AppLock` service with `status: 'off' | 'locked' | 'unlocked'`, worked out at start-up and on every `visibilitychange` from `unlockedUntil` and the `CLOCK`.
   - A successful unlock sets `unlockedUntil = now + 7 days` and resets `failures`.
   - The app shell renders `<app-lock-screen>` instead of `<router-outlet>` while locked, so no route content is created at all.
5. **Delays.**
   - `failures` counts wrong PINs. From the 5th, `blockedUntil = now + 30 s × 2^(failures − 5)`, capped at 15 min.
   - It is stored, so a restart doesn't skip the wait.
   - The clock is the injectable `CLOCK`, so tests are deterministic.
6. **UI.**
   - The lock screen has the app icon, "Unlock with Face ID" (shown and tried automatically when a passkey exists), the PIN dots and the existing keypad without the separator.
   - Settings → "App lock": a switch, "Change PIN", "Add / remove Face ID" and "Lock now".
   - The PIN sheets reuse `Keypad`. Files follow frontend/CLAUDE.md.

## Risks / Trade-offs

- [It is a privacy lock, not encryption] → Stated in the proposal and in Settings. Encryption would need key handling in every repository and is out of scope.
- [A forgotten PIN without Face ID locks the user out of their own data] → Setup warns about it and offers Face ID right after the PIN. Data is never deleted by the app.
- [`localStorage` can be edited with developer tools to skip the lock] → True for any client-only lock. Raising this bar needs encryption or server checks (the later plan).
- [Passkeys need HTTPS] → Fine on the production host and on localhost. Passkeys are hidden when `PublicKeyCredential` is unavailable.

## Migration Plan

- **No IndexedDB change.** The lock key is new, and a missing key means the lock is off, so current users see no change.
- **Rollback:** an older build ignores the key, so the app simply opens unlocked.
