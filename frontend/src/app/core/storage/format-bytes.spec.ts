import { formatBytes } from './format-bytes';

describe('formatBytes', () => {
  it('uses decimal units with at most one decimal place', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(999)).toBe('999 B');
    expect(formatBytes(850_000)).toBe('850 KB');
    expect(formatBytes(1_200_000)).toBe('1.2 MB');
    expect(formatBytes(2_000_000)).toBe('2 MB');
    expect(formatBytes(15_340_000)).toBe('15.3 MB');
    expect(formatBytes(3_000_000_000)).toBe('3 GB');
  });

  it('reads "Unknown" without an estimate', () => {
    expect(formatBytes(undefined)).toBe('Unknown');
    expect(formatBytes(Number.NaN)).toBe('Unknown');
  });
});
