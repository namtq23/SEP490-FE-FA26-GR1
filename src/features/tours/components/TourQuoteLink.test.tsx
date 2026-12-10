// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TourQuoteLink } from './TourQuoteLink';

const request = vi.hoisted(() => ({ data: undefined as unknown }));
vi.mock('@/features/tour-requests/hooks/use-tour-requests', () => ({ useTourRequest: () => request }));
vi.mock('@/features/settings/hooks/use-catalog', () => ({
  useSegments: () => ({ data: [{ id: 7, markupMinPct: 12 }] }),
}));

const href = () => screen.getByRole('link', { name: 'Tạo báo giá' }).getAttribute('href')!;

describe('TourQuoteLink', () => {
  afterEach(() => {
    cleanup();
    request.data = undefined;
  });
  it('prefills partner, date, guests, FOC, market and markup from the tour request', () => {
    request.data = {
      id: 131,
      partnerAgentId: 5,
      startDate: '2027-02-10',
      adultCount: 20,
      childCount: 0,
      marketSegmentId: 7,
    };
    render(<TourQuoteLink tourId={1555} tourRequestId={131} />, { wrapper: MemoryRouter });
    const url = new URL(href(), 'http://x');
    expect(url.pathname).toBe('/tours/1555/quotation/new');
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      tourRequestId: '131',
      partnerId: '5',
      startDate: '2027-02-10',
      segmentId: '7',
      markup: '12',
    });
    expect(url.searchParams.get('paying')).toBeTruthy();
  });
  it('opens an empty form for a tour not built from a request', () => {
    render(<TourQuoteLink tourId={9} tourRequestId={null} />, { wrapper: MemoryRouter });
    expect(href()).toBe('/tours/9/quotation/new');
  });
});
