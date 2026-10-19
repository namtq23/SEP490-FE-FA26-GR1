import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import type { SaveState } from '@/components/common/SaveIndicator';
import { now } from '@/lib/clock';
import { errorMessage } from '@/lib/query';
import type { Id, ISODateTime } from '@/types/common';
import { quotationService, type QuotationItemPatch } from '../services/quotation.service';
import type { Quotation, QuotationHeaderInput } from '../services/quotation.types';
import { applyEdits, EMPTY_EDITS, hasEdits, mergeEdits, type PendingEdits } from '../utils/draft-ops';
import { quoteKeys } from './use-quotes';

const AUTOSAVE_MS = 2_000;
const RETRY_MS = 10_000;

/**
 * Bản nháp làm việc + tự lưu (EXPERIENCE › SaveIndicator): sửa tại chỗ áp ngay lên bản sao để tổng
 * tính lại tức thì; ngừng gõ 2 giây thì lưu. Lỗi → "Chưa lưu được — Thử lại", tự thử lại mỗi 10 giây,
 * dữ liệu vẫn giữ. Thao tác rời rạc (thêm/xoá dòng, đổi phương án…) lưu phần đang chờ trước rồi mới chạy.
 */
export function useQuoteDraft(quote: Quotation | undefined) {
  const queryClient = useQueryClient();
  const id = quote?.id;
  const pendingRef = useRef<PendingEdits>(EMPTY_EDITS);
  const inFlightRef = useRef<PendingEdits>(EMPTY_EDITS);
  const chainRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const timerRef = useRef<number | null>(null);
  const [edits, setEdits] = useState<PendingEdits>(EMPTY_EDITS);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<ISODateTime | undefined>();

  const sync = useCallback(() => setEdits(mergeEdits(inFlightRef.current, pendingRef.current)), []);
  const clearTimer = () => {
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
  };

  const store = useCallback(
    (next: Quotation) => {
      queryClient.setQueryData(quoteKeys.detail(next.id), next);
      void queryClient.invalidateQueries({ queryKey: [...quoteKeys.all, 'list'] });
    },
    [queryClient],
  );

  const doFlush = useCallback(async (): Promise<boolean> => {
    const sent = pendingRef.current;
    if (!id || !hasEdits(sent)) return true;
    pendingRef.current = EMPTY_EDITS;
    inFlightRef.current = sent;
    setSaveState('saving');
    try {
      const current = queryClient.getQueryData<Quotation>(quoteKeys.detail(id));
      let latest: Quotation | undefined;
      if (Object.keys(sent.header).length) latest = await quotationService.updateHeader(id, sent.header);
      for (const [itemId, patch] of Object.entries(sent.items)) {
        const items = (latest ?? current)?.items;
        if (items && !items.some((i) => i.id === itemId)) continue; // dòng đã xoá
        latest = await quotationService.updateItem(id, itemId, patch);
      }
      if (latest) store(latest);
      inFlightRef.current = EMPTY_EDITS;
      sync();
      setSaveState('saved');
      setLastSavedAt(latest?.updatedAt ?? now());
      return true;
    } catch {
      pendingRef.current = mergeEdits(sent, pendingRef.current);
      inFlightRef.current = EMPTY_EDITS;
      sync();
      setSaveState('error');
      clearTimer();
      timerRef.current = window.setTimeout(() => void flushRef.current(), RETRY_MS);
      return false;
    }
  }, [id, queryClient, store, sync]);

  /** Lưu ngay phần đang chờ (Ctrl+S, "Lưu nháp", trước thao tác khác). Xếp hàng sau lần lưu đang chạy. */
  const flush = useCallback((): Promise<boolean> => {
    clearTimer();
    chainRef.current = chainRef.current.then(doFlush, doFlush);
    return chainRef.current;
  }, [doFlush]);
  const flushRef = useRef(flush);
  useEffect(() => {
    flushRef.current = flush;
  }, [flush]);

  const schedule = useCallback(() => {
    clearTimer();
    setSaveState('saving');
    timerRef.current = window.setTimeout(() => void flushRef.current(), AUTOSAVE_MS);
  }, []);

  const editHeader = useCallback(
    (header: Partial<QuotationHeaderInput>) => {
      pendingRef.current = mergeEdits(pendingRef.current, { header, items: {} });
      sync();
      schedule();
    },
    [schedule, sync],
  );

  const editItem = useCallback(
    (itemId: Id, patch: QuotationItemPatch) => {
      pendingRef.current = mergeEdits(pendingRef.current, { header: {}, items: { [itemId]: patch } });
      sync();
      schedule();
    },
    [schedule, sync],
  );

  /** Thao tác rời rạc trả về báo giá mới (thêm/xoá/chuyển dòng, phương án, quy tắc). */
  const act = useCallback(
    async (run: () => Promise<Quotation>, success?: string): Promise<Quotation | undefined> => {
      await flush();
      setSaveState('saving');
      try {
        const next = await run();
        store(next);
        setSaveState('saved');
        setLastSavedAt(next.updatedAt);
        if (success) toast.success(success);
        return next;
      } catch (error) {
        setSaveState('idle');
        toast.error(errorMessage(error));
        return undefined;
      }
    },
    [flush, store],
  );

  // Rời trang khi còn thay đổi chưa lưu → trình duyệt hỏi; rời màn trong app → lưu nốt.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasEdits(pendingRef.current) || hasEdits(inFlightRef.current)) e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      void flushRef.current();
    };
  }, []);

  const draft = useMemo(() => (quote ? applyEdits(quote, edits) : undefined), [quote, edits]);

  return {
    draft,
    editHeader,
    editItem,
    act,
    flush,
    saveState,
    savedAt: lastSavedAt ?? quote?.updatedAt,
    retry: () => void flush(),
  };
}

export type QuoteDraft = ReturnType<typeof useQuoteDraft>;
