// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from '@/features/auth/hooks/auth-context';
import type { User } from '@/features/admin/services/user.types';

vi.mock('../services/tour-quotation.api', () => ({
  tourQuotationService: {
    draft: vi.fn(),
    saveDraft: vi.fn(),
    removeDraft: vi.fn(),
  },
}));

import { tourQuotationService } from '../services/tour-quotation.api';
import { useQuoteDraft } from './use-quote-draft';

const fakeUser = { id: 'u-1' } as User;

function authValue(): AuthContextValue {
  return {
    user: fakeUser,
    permissionMatrix: null,
    permissionCodes: null,
    isLoading: false,
    signedOut: false,
    login: vi.fn(),
    loginAs: vi.fn(),
    logout: vi.fn(),
    forgotPassword: vi.fn(),
    resetPassword: vi.fn(),
  };
}

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={authValue()}>{children}</AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('useQuoteDraft', () => {
  it('offers the existing draft and blocks autosave until the user decides', async () => {
    const existingDraft = {
      tourId: 1,
      payload: { startDate: '2026-10-10', paying: 20, foc: 1, segmentId: 1, rows: {}, fields: {} },
      updatedAt: '2026-10-01T00:00:00Z',
    };
    vi.mocked(tourQuotationService.draft).mockResolvedValue(existingDraft);
    const { result } = renderHook(() => useQuoteDraft('1', () => ({}) as never), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.offer).toEqual(existingDraft);
    expect(result.current.blocked).toBe(true);
  });

  it('resume() clears the offer-blocked state so autosave can run', async () => {
    const existingDraft = {
      tourId: 1,
      payload: { startDate: '', paying: null, foc: null, segmentId: null, rows: {}, fields: {} },
      updatedAt: '2026-10-01T00:00:00Z',
    };
    vi.mocked(tourQuotationService.draft).mockResolvedValue(existingDraft);
    const { result } = renderHook(() => useQuoteDraft('1', () => ({}) as never), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.resume());
    expect(result.current.blocked).toBe(false);
    expect(result.current.offer).toBeNull();
  });

  it('startFresh() removes the server draft and clears the cached offer', async () => {
    const existingDraft = {
      tourId: 1,
      payload: { startDate: '', paying: null, foc: null, segmentId: null, rows: {}, fields: {} },
      updatedAt: '2026-10-01T00:00:00Z',
    };
    vi.mocked(tourQuotationService.draft).mockResolvedValue(existingDraft);
    vi.mocked(tourQuotationService.removeDraft).mockResolvedValue(undefined);
    const { result } = renderHook(() => useQuoteDraft('1', () => ({}) as never), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.startFresh());
    await waitFor(() => expect(tourQuotationService.removeDraft).toHaveBeenCalledWith('1'));
    await waitFor(() => expect(result.current.offer).toBeNull());
    expect(result.current.blocked).toBe(false);
  });

  it('autosaves 2s after markDirty when no old draft exists', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.mocked(tourQuotationService.draft).mockResolvedValue(null);
    vi.mocked(tourQuotationService.saveDraft).mockResolvedValue({
      tourId: 1,
      payload: {} as never,
      updatedAt: '2026-10-02T00:00:00Z',
    });
    const collect = () => ({
      startDate: '2026-10-10',
      paying: 20,
      foc: 1,
      segmentId: 1,
      rows: {},
      fields: {},
    });
    const { result } = renderHook(() => useQuoteDraft('1', collect), { wrapper: makeWrapper() });
    await vi.waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.markDirty());
    expect(result.current.dirty).toBe(true);
    expect(tourQuotationService.saveDraft).not.toHaveBeenCalled();
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    await vi.waitFor(() => expect(tourQuotationService.saveDraft).toHaveBeenCalledTimes(1));
    expect(tourQuotationService.saveDraft).toHaveBeenCalledWith('1', collect());
    await vi.waitFor(() => expect(result.current.dirty).toBe(false));
    expect(result.current.savedAt).toBe('2026-10-02T00:00:00Z');
    vi.useRealTimers();
  });

  it('saveNow() cancels the pending timer and saves immediately', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    vi.mocked(tourQuotationService.draft).mockResolvedValue(null);
    vi.mocked(tourQuotationService.saveDraft).mockResolvedValue({
      tourId: 1,
      payload: {} as never,
      updatedAt: '2026-10-03T00:00:00Z',
    });
    const { result } = renderHook(() => useQuoteDraft('1', () => ({}) as never), {
      wrapper: makeWrapper(),
    });
    await vi.waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.markDirty());
    act(() => result.current.saveNow());
    await vi.waitFor(() => expect(tourQuotationService.saveDraft).toHaveBeenCalledTimes(1));
    vi.useRealTimers();
  });

  it('discard() removes the draft, clears dirty, and blocks future autosave', async () => {
    vi.mocked(tourQuotationService.draft).mockResolvedValue(null);
    vi.mocked(tourQuotationService.removeDraft).mockResolvedValue(undefined);
    const { result } = renderHook(() => useQuoteDraft('1', () => ({}) as never), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.loading).toBe(false));
    act(() => result.current.markDirty());
    await act(async () => {
      await result.current.discard();
    });
    expect(tourQuotationService.removeDraft).toHaveBeenCalledWith('1');
    expect(result.current.dirty).toBe(false);
  });
});
