import { equalBytes, fromBase64Url, randomBytes, toBase64Url } from './bytes';

export interface PinHash {
  salt: string;
  iterations: number;
  hash: string;
  length: number;
}

export const PIN_ITERATIONS = 310_000;
export const PIN_PATTERN = /^\d{4,6}$/;

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPin(pin: string, iterations = PIN_ITERATIONS): Promise<PinHash> {
  if (!PIN_PATTERN.test(pin)) throw new Error('PIN must be 4 to 6 digits');
  const salt = randomBytes(16);
  const hash = await derive(pin, salt, iterations);
  return { salt: toBase64Url(salt), iterations, hash: toBase64Url(hash), length: pin.length };
}

export async function verifyPin(pin: string, stored: PinHash): Promise<boolean> {
  const hash = await derive(pin, fromBase64Url(stored.salt), stored.iterations);
  return equalBytes(hash, fromBase64Url(stored.hash));
}
