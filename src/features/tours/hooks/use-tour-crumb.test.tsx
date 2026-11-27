// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { BreadcrumbLabelContext } from '@/lib/breadcrumb-label';
import { useTourCrumb } from './use-tour-crumb';

function wrapperWith(setTrailLabel: (path: string, label: string | null) => void) {
  return ({ children }: { children: ReactNode }) => (
    <BreadcrumbLabelContext.Provider
      value={{ label: null, setLabel: () => undefined, trail: {}, setTrailLabel }}
    >
      {children}
    </BreadcrumbLabelContext.Provider>
  );
}

describe('useTourCrumb', () => {
  it('sets the trail label to the (shortened) tour name at /tours/:id when a tour is given', () => {
    const setTrailLabel = vi.fn();
    const tour = { id: 42, code: 'T-042', name: 'Đà Nẵng - Hội An 3N2Đ' };
    renderHook(() => useTourCrumb(tour), { wrapper: wrapperWith(setTrailLabel) });
    expect(setTrailLabel).toHaveBeenCalledWith('/tours/42', 'Đà Nẵng - Hội An 3N2Đ');
  });

  it('truncates names longer than 32 characters with an ellipsis', () => {
    const setTrailLabel = vi.fn();
    const longName = 'Tour rất rất rất rất dài tên quá ba mươi hai ký tự';
    renderHook(() => useTourCrumb({ id: 1, code: 'T-1', name: longName }), {
      wrapper: wrapperWith(setTrailLabel),
    });
    const label = setTrailLabel.mock.calls[0]![1] as string;
    expect(label.endsWith('…')).toBe(true);
    expect(label.length).toBe(32);
  });

  it('clears the trail label (path null) when no tour is given', () => {
    const setTrailLabel = vi.fn();
    renderHook(() => useTourCrumb(undefined), { wrapper: wrapperWith(setTrailLabel) });
    expect(setTrailLabel).not.toHaveBeenCalled();
  });

  it('clears the label for the previous path on unmount/update', () => {
    const setTrailLabel = vi.fn();
    const { unmount } = renderHook(() => useTourCrumb({ id: 7, code: 'T-7', name: 'Huế' }), {
      wrapper: wrapperWith(setTrailLabel),
    });
    unmount();
    expect(setTrailLabel).toHaveBeenLastCalledWith('/tours/7', null);
  });
});
