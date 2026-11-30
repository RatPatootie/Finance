import { hashPin, PIN_ITERATIONS, verifyPin } from './pin';

describe('PIN hashing', () => {
  it('verifies the same PIN and rejects another', async () => {
    const stored = await hashPin('2580', 1_000);
    expect(await verifyPin('2580', stored)).toBe(true);
    expect(await verifyPin('2581', stored)).toBe(false);
    expect(await verifyPin('25800', stored)).toBe(false);
  });

  it('salts every hash, so two hashes of one PIN differ', async () => {
    const a = await hashPin('2580', 1_000);
    const b = await hashPin('2580', 1_000);
    expect(a.salt).not.toBe(b.salt);
    expect(a.hash).not.toBe(b.hash);
  });

  it('stores no trace of the PIN itself', async () => {
    const stored = await hashPin('258025', 1_000);
    const json = JSON.stringify(stored);
    expect(json).not.toContain('258025');
    expect(Object.keys(stored).sort()).toEqual(['hash', 'iterations', 'length', 'salt']);
  });

  it('uses at least 310 000 iterations by default and accepts only 4-6 digits', async () => {
    expect(PIN_ITERATIONS).toBeGreaterThanOrEqual(310_000);
    await expect(hashPin('123')).rejects.toThrow();
    await expect(hashPin('1234567')).rejects.toThrow();
    await expect(hashPin('12a4')).rejects.toThrow();
  });

  it('works with the full iteration count', async () => {
    const stored = await hashPin('2580');
    expect(stored.iterations).toBe(PIN_ITERATIONS);
    expect(await verifyPin('2580', stored)).toBe(true);
  });
});
