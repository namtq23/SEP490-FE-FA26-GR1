import { describe, expect, it } from 'vitest';
import { ruleEffect } from './rule-effect';

describe('ruleEffect', () => {
  it('applies a percent discount and rounds VND to 1.000 ₫', () => {
    expect(ruleEffect({ kind: 'discount', value: { mode: 'percent', amount: -10 } }, 750_000, 'VND')).toEqual(
      {
        before: 750_000,
        after: 675_000,
      },
    );
    expect(
      ruleEffect({ kind: 'surcharge', value: { mode: 'percent', amount: 15 } }, 1_155_000, 'VND')?.after,
    ).toBe(1_328_000);
  });

  it('rounds half up without floating-point drift', () => {
    expect(
      ruleEffect({ kind: 'surcharge', value: { mode: 'percent', amount: 15 } }, 750_000, 'VND')?.after,
    ).toBe(863_000);
  });

  it('adds a signed amount in the same currency', () => {
    const rule = {
      kind: 'discount' as const,
      value: { mode: 'amount' as const, amount: -200_000, currency: 'VND' as const },
    };
    expect(ruleEffect(rule, 750_000, 'VND')).toEqual({ before: 750_000, after: 550_000 });
  });

  it('keeps cents for USD and never goes below zero', () => {
    expect(ruleEffect({ kind: 'surcharge', value: { mode: 'percent', amount: 15 } }, 140, 'USD')?.after).toBe(
      161,
    );
    const big = {
      kind: 'discount' as const,
      value: { mode: 'amount' as const, amount: -500, currency: 'USD' as const },
    };
    expect(ruleEffect(big, 140, 'USD')?.after).toBe(0);
  });

  it('has no price effect for FOC, min-stay, markup, other currencies or empty cells', () => {
    expect(ruleEffect({ kind: 'foc', value: { mode: 'percent', amount: 0 } }, 750_000, 'VND')).toBeNull();
    expect(
      ruleEffect({ kind: 'min_stay', value: { mode: 'percent', amount: 0 } }, 750_000, 'VND'),
    ).toBeNull();
    expect(ruleEffect({ kind: 'markup', value: { mode: 'percent', amount: 12 } }, 750_000, 'VND')).toBeNull();
    const usd = {
      kind: 'surcharge' as const,
      value: { mode: 'amount' as const, amount: 20, currency: 'USD' as const },
    };
    expect(ruleEffect(usd, 750_000, 'VND')).toBeNull();
    expect(ruleEffect({ kind: 'discount', value: { mode: 'percent', amount: -10 } }, null, 'VND')).toBeNull();
  });
});
