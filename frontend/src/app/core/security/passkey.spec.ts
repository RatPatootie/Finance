import { concatBytes, randomBytes, toBase64Url } from './bytes';
import { AssertionParts, derToRaw, StoredPasskey, verifyAssertion } from './passkey';

const ORIGIN = 'https://finance.example';
const RP_ID = 'finance.example';

function integerDer(bytes: Uint8Array): Uint8Array {
  let i = 0;
  while (i < bytes.length - 1 && bytes[i] === 0) i++;
  let v = bytes.slice(i);
  if (v[0] & 0x80) v = concatBytes(new Uint8Array([0]), v);
  return concatBytes(new Uint8Array([0x02, v.length]), v);
}

function rawToDer(raw: Uint8Array): Uint8Array<ArrayBuffer> {
  const body = concatBytes(integerDer(raw.slice(0, 32)), integerDer(raw.slice(32)));
  return concatBytes(new Uint8Array([0x30, body.length]), body);
}

async function setup() {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const spki = new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey));
  const stored: StoredPasskey = { credentialId: toBase64Url(randomBytes(16)), publicKey: toBase64Url(spki), alg: -7 };

  async function assertion(
    challenge: Uint8Array,
    options: { flags?: number; type?: string; origin?: string; rpId?: string; signChallenge?: Uint8Array } = {},
  ): Promise<AssertionParts> {
    const rpHash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(options.rpId ?? RP_ID)));
    const authenticatorData = concatBytes(rpHash, new Uint8Array([options.flags ?? 0x05, 0, 0, 0, 1]));
    const clientDataJSON = new TextEncoder().encode(
      JSON.stringify({
        type: options.type ?? 'webauthn.get',
        challenge: toBase64Url(options.signChallenge ?? challenge),
        origin: options.origin ?? ORIGIN,
      }),
    ) as Uint8Array<ArrayBuffer>;
    const clientHash = new Uint8Array(await crypto.subtle.digest('SHA-256', clientDataJSON));
    const raw = new Uint8Array(
      await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, concatBytes(authenticatorData, clientHash)),
    );
    return { authenticatorData, clientDataJSON, signature: rawToDer(raw) };
  }

  return { stored, assertion };
}

describe('passkey assertion check', () => {
  it('accepts a correctly signed, user-verified answer to our challenge', async () => {
    const { stored, assertion } = await setup();
    const challenge = randomBytes(32);
    expect(await verifyAssertion(stored, await assertion(challenge), challenge, ORIGIN, RP_ID)).toBe(true);
  });

  it('rejects another challenge, origin, site or type', async () => {
    const { stored, assertion } = await setup();
    const challenge = randomBytes(32);
    const check = async (parts: AssertionParts) => verifyAssertion(stored, parts, challenge, ORIGIN, RP_ID);
    expect(await check(await assertion(challenge, { signChallenge: randomBytes(32) }))).toBe(false);
    expect(await check(await assertion(challenge, { origin: 'https://evil.example' }))).toBe(false);
    expect(await check(await assertion(challenge, { rpId: 'evil.example' }))).toBe(false);
    expect(await check(await assertion(challenge, { type: 'webauthn.create' }))).toBe(false);
  });

  it('requires user verification (Face ID / Touch ID), not just presence', async () => {
    const { stored, assertion } = await setup();
    const challenge = randomBytes(32);
    expect(await verifyAssertion(stored, await assertion(challenge, { flags: 0x01 }), challenge, ORIGIN, RP_ID)).toBe(false);
  });

  it('rejects a tampered signature or data, and another key', async () => {
    const { stored, assertion } = await setup();
    const challenge = randomBytes(32);
    const parts = await assertion(challenge);
    const badSig = { ...parts, signature: parts.signature.slice() };
    badSig.signature[10] ^= 0xff;
    expect(await verifyAssertion(stored, badSig, challenge, ORIGIN, RP_ID)).toBe(false);
    const badData = { ...parts, authenticatorData: parts.authenticatorData.slice() };
    badData.authenticatorData[36] ^= 0x01;
    expect(await verifyAssertion(stored, badData, challenge, ORIGIN, RP_ID)).toBe(false);
    const other = await setup();
    expect(await verifyAssertion(other.stored, parts, challenge, ORIGIN, RP_ID)).toBe(false);
  });

  it('turns a DER signature into 64 raw bytes', () => {
    const raw = randomBytes(64);
    raw[0] |= 0x80;
    expect(Array.from(derToRaw(rawToDer(raw)))).toEqual(Array.from(raw));
  });
});
