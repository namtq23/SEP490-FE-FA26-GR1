// @vitest-environment jsdom
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AuthContext, type AuthContextValue } from '@/features/auth/hooks/auth-context';
import type { User } from '@/features/admin/services/user.types';

vi.mock('../services/tours.api', () => ({
  toursService: {
    list: vi.fn(),
    creators: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setStatus: vi.fn(),
    reorderDays: vi.fn(),
    removeDay: vi.fn(),
    insertDay: vi.fn(),
    saveDay: vi.fn(),
  },
}));
vi.mock('../services/tour-quotation.api', () => ({
  tourQuotationService: {
    preview: vi.fn(),
  },
}));

import { toursService } from '../services/tours.api';
import { tourQuotationService } from '../services/tour-quotation.api';
import { useTour, useTourCreators, useTourMutation, useTours, usePricePreview } from './use-tours';

const fakeUser = { id: 'u-1' } as User;

function authValue(user: User | null): AuthContextValue {
  return {
    user,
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

function makeWrapper(user: User | null = fakeUser) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <AuthContext.Provider value={authValue(user)}>{children}</AuthContext.Provider>
    </QueryClientProvider>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
});

const query = { page: 1, pageSize: 20 };

describe('useTours', () => {
  it('fetches the tour list when a user is signed in', async () => {
    vi.mocked(toursService.list).mockResolvedValue({
      data: [],
      meta: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });
    const { result } = renderHook(() => useTours(query), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.list).toHaveBeenCalledWith(query);
  });

  it('does not fetch when there is no signed-in user', () => {
    const { result } = renderHook(() => useTours(query), { wrapper: makeWrapper(null) });
    expect(result.current.fetchStatus).toBe('idle');
    expect(toursService.list).not.toHaveBeenCalled();
  });
});

describe('useTourCreators', () => {
  it('fetches creators list', async () => {
    vi.mocked(toursService.creators).mockResolvedValue([{ id: 1, name: 'Lan', tourCount: 3 }]);
    const { result } = renderHook(() => useTourCreators(), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(result.current.data).toEqual([{ id: 1, name: 'Lan', tourCount: 3 }]);
  });
});

describe('useTour', () => {
  it('does not fetch when id is empty', () => {
    renderHook(() => useTour(''), { wrapper: makeWrapper() });
    expect(toursService.get).not.toHaveBeenCalled();
  });

  it('fetches a tour by id when id is present', async () => {
    vi.mocked(toursService.get).mockResolvedValue({ id: 1 } as never);
    const { result } = renderHook(() => useTour('1'), { wrapper: makeWrapper() });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.get).toHaveBeenCalledWith('1');
  });
});

describe('usePricePreview', () => {
  it('is disabled until startDate matches YYYY-MM-DD and segmentId is set', () => {
    renderHook(() => usePricePreview('1', '', null, 20, 1), { wrapper: makeWrapper() });
    expect(tourQuotationService.preview).not.toHaveBeenCalled();
  });

  it('is disabled with a malformed startDate even if segment is set', () => {
    renderHook(() => usePricePreview('1', '10-10-2026', 5, 20, 1), { wrapper: makeWrapper() });
    expect(tourQuotationService.preview).not.toHaveBeenCalled();
  });

  it('fetches once startDate + segmentId are valid', async () => {
    vi.mocked(tourQuotationService.preview).mockResolvedValue([]);
    const { result } = renderHook(() => usePricePreview('1', '2026-10-10', 5, 20, 1), {
      wrapper: makeWrapper(),
    });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(tourQuotationService.preview).toHaveBeenCalledWith('1', '2026-10-10', 5, 20, 1);
  });
});

describe('useTourMutation', () => {
  it('creates a tour via command kind "create" without requiring an id', async () => {
    vi.mocked(toursService.create).mockResolvedValue({ id: 9 } as never);
    const { result } = renderHook(() => useTourMutation(), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'create', input: { name: 'X', durationDays: 2 } as never });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.create).toHaveBeenCalledWith({ name: 'X', durationDays: 2 });
  });

  it('throws when no id is provided for a non-create command', async () => {
    const { result } = renderHook(() => useTourMutation(undefined), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'status', status: 'ACTIVE' });
    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(new Error('Chưa xác định tour.'));
  });

  it('routes "status" to setStatus with the given id', async () => {
    vi.mocked(toursService.setStatus).mockResolvedValue({ id: 3 } as never);
    const { result } = renderHook(() => useTourMutation('3'), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'status', status: 'DRAFT' });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.setStatus).toHaveBeenCalledWith('3', 'DRAFT');
  });

  it('routes "order" to reorderDays', async () => {
    vi.mocked(toursService.reorderDays).mockResolvedValue({ id: 3 } as never);
    const { result } = renderHook(() => useTourMutation('3'), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'order', order: [2, 1] });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.reorderDays).toHaveBeenCalledWith('3', [2, 1]);
  });

  it('routes "insert" to insertDay', async () => {
    vi.mocked(toursService.insertDay).mockResolvedValue({ id: 3 } as never);
    const { result } = renderHook(() => useTourMutation('3'), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'insert', at: 2 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.insertDay).toHaveBeenCalledWith('3', 2);
  });

  it('routes "removeDay" to removeDay', async () => {
    vi.mocked(toursService.removeDay).mockResolvedValue({ id: 3 } as never);
    const { result } = renderHook(() => useTourMutation('3'), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'removeDay', dayNumber: 2 });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.removeDay).toHaveBeenCalledWith('3', 2);
  });

  it('routes "header" to update', async () => {
    vi.mocked(toursService.update).mockResolvedValue({ id: 3 } as never);
    const { result } = renderHook(() => useTourMutation('3'), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'header', input: { name: 'N', durationDays: 3, description: null } });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.update).toHaveBeenCalledWith('3', { name: 'N', durationDays: 3, description: null });
  });

  it('routes "day" to saveDay', async () => {
    vi.mocked(toursService.saveDay).mockResolvedValue({ id: 3 } as never);
    const { result } = renderHook(() => useTourMutation('3'), { wrapper: makeWrapper() });
    result.current.mutate({ kind: 'day', dayNumber: 2, input: { title: 'T' } as never });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(toursService.saveDay).toHaveBeenCalledWith('3', 2, { title: 'T' });
  });
});
