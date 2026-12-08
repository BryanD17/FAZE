import { describe, expect, it } from 'vitest';
import { tierOf, tierRange, TIERS } from './tier.ts';

describe('tierOf', () => {
  it.each([
    [0, 'D'],
    [24, 'D'],
    [25, 'C'],
    [49, 'C'],
    [50, 'B'],
    [69, 'B'],
    [70, 'A'],
    [89, 'A'],
    [90, 'S'],
    [100, 'S'],
  ] as const)('maps %i to %s', (score, tier) => {
    expect(tierOf(score)).toBe(tier);
  });

  it('clamps out-of-range and non-finite scores', () => {
    expect(tierOf(-5)).toBe('D');
    expect(tierOf(140)).toBe('S');
    expect(tierOf(Number.NaN)).toBe('D');
  });

  it('rounds before choosing a tier', () => {
    expect(tierOf(89.6)).toBe('S');
    expect(tierOf(89.4)).toBe('A');
  });
});

describe('tierRange', () => {
  it('covers 0–100 without gaps', () => {
    expect(TIERS.map(tierRange)).toEqual(['90–100', '70–89', '50–69', '25–49', '0–24']);
  });
});
