import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import type { Id } from '@/types/common';
import type { Quotation } from '../services/quotation.types';
import type { QuoteWarning } from '../utils/pricing.types';

const HIGHLIGHT_MS = 2_500;

function focusDayBand(dayNo: number) {
  const band = document.querySelector<HTMLElement>(`[data-day="${dayNo}"]`);
  band?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  band?.querySelector<HTMLElement>('button[aria-pressed]')?.focus({ preventScroll: true });
}

/**
 * Trạng thái hiển thị của Trình tạo: ngày đang chọn (đích của `n`), ngày thu gọn, dòng đang tô
 * (bấm cảnh báo → cuộn tới, focus và tô dòng gây ra trong 2,5 giây).
 */
export function useBuilderView(quote: Quotation) {
  const [searchParams] = useSearchParams();
  const requestedItem = searchParams.get('item');
  const focusedRequest = useRef<string | null>(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [collapsed, setCollapsed] = useState<Set<number>>(
    () => new Set(quote.itinerary.filter((d) => d.dayNo > 3).map((d) => d.dayNo)),
  );
  const [highlightId, setHighlightId] = useState<Id | null>(null);

  useEffect(() => {
    if (!highlightId) return;
    const row = document.querySelector<HTMLElement>(`[data-item-id="${highlightId}"]`);
    row?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    row?.focus({ preventScroll: true });
    const timer = window.setTimeout(() => setHighlightId(null), HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [highlightId]);

  const expand = useCallback((dayNo: number) => {
    setCollapsed((cur) => {
      if (!cur.has(dayNo)) return cur;
      const next = new Set(cur);
      next.delete(dayNo);
      return next;
    });
  }, []);

  const toggleDay = (dayNo: number) =>
    setCollapsed((cur) => {
      const next = new Set(cur);
      if (next.has(dayNo)) next.delete(dayNo);
      else next.add(dayNo);
      return next;
    });

  const toggleAll = () =>
    setCollapsed((cur) =>
      quote.itinerary.every((d) => cur.has(d.dayNo))
        ? new Set()
        : new Set(quote.itinerary.map((d) => d.dayNo)),
    );

  /** Tô và cuộn tới dòng (mở ngày chứa dòng nếu đang thu gọn). */
  const showItem = useCallback(
    (itemId: Id) => {
      const item = quote.items.find((i) => i.id === itemId);
      if (item) {
        expand(item.dayNo);
        setSelectedDay(item.dayNo);
      }
      setHighlightId(null);
      window.setTimeout(() => setHighlightId(itemId), 0);
    },
    [expand, quote.items],
  );

  useEffect(() => {
    if (!requestedItem) {
      focusedRequest.current = null;
      return;
    }
    if (!/^\d+$/.test(requestedItem)) return;
    const requestKey = `${quote.id}:${requestedItem}`;
    if (focusedRequest.current === requestKey) return;
    const item = quote.items.find((i) => i.id === requestedItem || i.id.split('@')[0] === requestedItem);
    if (!item) return;
    const timer = window.setTimeout(() => {
      focusedRequest.current = requestKey;
      showItem(item.id);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [requestedItem, quote.id, quote.items, showItem]);

  const jump = (w: QuoteWarning) => {
    if (w.itemId) return showItem(w.itemId);
    if (w.code === 'night_without_hotel' && w.dayNo) {
      const day = w.dayNo;
      setSelectedDay(day);
      window.setTimeout(() => focusDayBand(day), 0);
      return;
    }
    if (w.code === 'margin_below_floor') {
      const card = document.getElementById('statement-card');
      card?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return card?.focus({ preventScroll: true });
    }
    document.getElementById('compare-title')?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };

  const stepDay = (delta: number) => {
    const next = Math.min(quote.itinerary.length, Math.max(1, selectedDay + delta));
    setSelectedDay(next);
    window.setTimeout(() => focusDayBand(next), 0);
  };

  return {
    selectedDay,
    setSelectedDay,
    collapsed,
    toggleDay,
    toggleAll,
    expand,
    highlightId,
    showItem,
    jump,
    stepDay,
  };
}
