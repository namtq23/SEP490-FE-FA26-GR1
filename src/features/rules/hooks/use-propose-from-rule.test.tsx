// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { PriceRule } from '../services/rule.types';

const mutate = vi.fn();
const navigate = vi.fn();
let isPending = false;

vi.mock('react-router', () => ({
  useNavigate: () => navigate,
}));

vi.mock('./use-rules', () => ({
  useSaveSharedDraft: () => ({ mutate, isPending }),
}));

import { useProposeFromRule } from './use-propose-from-rule';

const sampleRule = {
  id: 'r-1',
  code: 'QT-01',
  name: 'Giảm 5%',
  kind: 'discount',
  value: { mode: 'percent', amount: 5 },
  serviceTypes: ['hotel'],
  conditions: [],
  validFrom: '2026-01-01',
  validTo: '2026-12-31',
  status: 'active',
  createdBy: 'u-1',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
} as PriceRule;

describe('useProposeFromRule (#68 / SD-24)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isPending = false;
  });

  it('ignores duplicate propose calls while save is pending', () => {
    isPending = true;
    const { result } = renderHook(() => useProposeFromRule());
    result.current(sampleRule);
    expect(mutate).not.toHaveBeenCalled();
  });

  it('calls save.mutate when not pending', () => {
    const { result } = renderHook(() => useProposeFromRule());
    result.current(sampleRule);
    expect(mutate).toHaveBeenCalledTimes(1);
  });
});
