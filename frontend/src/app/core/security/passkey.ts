import { concatBytes, equalBytes, fromBase64Url, randomBytes, toBase64Url } from './bytes';

export interface StoredPasskey {
  credentialId: string;
  publicKey: string;
  alg: number;
}

export interface AssertionParts {
  authenticatorData: Uint8Array<ArrayBuffer>;
  clientDataJSON: Uint8Array<ArrayBuffer>;
  signature: Uint8Array<ArrayBuffer>;
}

const ES256 = -7;
const RS256 = -257;
const FLAG_USER_PRESENT = 0x01;
const FLAG_USER_VERIFIED = 0x04;

export async function passkeySupported(): Promise<boolean> {
  if (typeof PublicKeyCredential === 'undefined' || !navigator.credentials) return false;
  try {
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
  } catch {
    return false;
  }
}

export async function createPasskey(rpId = location.hostname): Promise<StoredPasskey> {
  const credential = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: 'Finance', id: rpId },
      user: { id: randomBytes(16), name: 'finance', displayName: 'Finance' },
      pubKeyCredParams: [
        { type: 'public-key', alg: ES256 },
        { type: 'public-key', alg: RS256 },
      ],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
      attestation: 'none',
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error('No passkey was created');
  const response = credential.response as AuthenticatorAttestationResponse;
  const publicKey = response.getPublicKey();
  if (!publicKey) throw new Error('The passkey has no usable public key');
  return { credentialId: toBase64Url(credential.rawId), publicKey: toBase64Url(publicKey), alg: response.getPublicKeyAlgorithm() };
}

export async function requestAssertion(stored: StoredPasskey, challenge: Uint8Array<ArrayBuffer>, rpId = location.hostname): Promise<AssertionParts> {
  const credential = (await navigator.credentials.get({
    publicKey: {
      challenge,
      rpId,
      allowCredentials: [{ type: 'public-key', id: fromBase64Url(stored.credentialId) }],
      userVerification: 'required',
      timeout: 60_000,
    },
  })) as PublicKeyCredential | null;
  if (!credential) throw new Error('No passkey answer');
  const response = credential.response as AuthenticatorAssertionResponse;
  return {
    authenticatorData: new Uint8Array(response.authenticatorData),
    clientDataJSON: new Uint8Array(response.clientDataJSON),
    signature: new Uint8Array(response.signature),
  };
}

// WebAuthn returns ECDSA signatures in DER, but WebCrypto verifies the raw r||s form.
export function derToRaw(der: Uint8Array): Uint8Array<ArrayBuffer> {
  let offset = 2;
  const read = () => {
    const length = der[offset + 1];
    let value = der.slice(offset + 2, offset + 2 + length);
    offset += 2 + length;
    while (value.length > 32 && value[0] === 0) value = value.slice(1);
    const padded = new Uint8Array(32);
    padded.set(value, 32 - value.length);
    return padded;
  };
  return concatBytes(read(), read());
}

export async function verifyAssertion(
  stored: StoredPasskey,
  parts: AssertionParts,
  challenge: Uint8Array,
  origin = location.origin,
  rpId = location.hostname,
): Promise<boolean> {
  let client: { type?: string; challenge?: string; origin?: string };
  try {
    client = JSON.parse(new TextDecoder().decode(parts.clientDataJSON));
  } catch {
    return false;
  }
  if (client.type !== 'webauthn.get' || client.origin !== origin || client.challenge !== toBase64Url(challenge)) return false;

  const auth = parts.authenticatorData;
  if (auth.length < 37) return false;
  const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(rpId)));
  if (!equalBytes(auth.slice(0, 32), rpHash)) return false;
  const flags = auth[32];
  if (!(flags & FLAG_USER_PRESENT) || !(flags & FLAG_USER_VERIFIED)) return false;

  const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', parts.clientDataJSON));
  const signed = concatBytes(auth, clientHash);
  try {
    if (stored.alg === ES256) {
      const key = await crypto.subtle.importKey('spki', fromBase64Url(stored.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
      return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, key, derToRaw(parts.signature), signed);
    }
    if (stored.alg === RS256) {
      const key = await crypto.subtle.importKey('spki', fromBase64Url(stored.publicKey), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
      return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, parts.signature, signed);
    }
  } catch {
    return false;
  }
  return false;
}

export async function unlockWithPasskey(stored: StoredPasskey): Promise<boolean> {
  const challenge = randomBytes(32);
  const parts = await requestAssertion(stored, challenge);
  return verifyAssertion(stored, parts, challenge);
}
