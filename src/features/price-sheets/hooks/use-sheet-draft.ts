import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SaveState } from '@/components/common/SaveIndicator';
import { now } from '@/lib/clock';
import type { Id, ISODateTime } from '@/types/common';
import { priceSheetService } from '../services/price-sheet.service';
import type { PriceSheetDetail } from '../services/price-sheet-view.types';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import { addToDraft, cellKey, mergeCell, settleDraft, type DraftMap } from '../utils/draft-overlay';
import { priceSheetKeys } from './use-price-sheets';

/** Tự lưu sau 2 giây ngừng gõ; lỗi → tự thử lại mỗi 10 giây (EXPERIENCE › State Patterns). */
export const AUTOSAVE_DELAY_MS = 2_000;
export const RETRY_DELAY_MS = 10_000;

export interface SheetDraft {
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
  /** Ô hiển thị (đã lưu + nháp) — dùng cho tiến độ, cờ, Σ. */
  cells: PriceCell[];
  edit: (patches: PriceCellPatch[]) => void;
  flush: () => Promise<boolean>;
  retry: () => void;
  state: SaveState;
  savedAt?: ISODateTime;
  pending: boolean;
}

export function useSheetDraft(detail: PriceSheetDetail | undefined): SheetDraft {
  const queryClient = useQueryClient();
  const sheetId = detail?.sheet.id;
  const [draft, setDraft] = useState<DraftMap>({});
  const [state, setState] = useState<SaveState>('idle');
  const [savedAt, setSavedAt] = useState<ISODateTime>();
  const draftRef = useRef(draft);
  const timer = useRef<number | null>(null);
  const saving = useRef<Promise<boolean> | null>(null);

  useEffect(() => {
    draftRef.current = draft;
  }, [draft]);

  const clearTimer = () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
    timer.current = null;
  };

  const save = useCallback(async (): Promise<boolean> => {
    clearTimer();
    if (saving.current) await saving.current;
    const snapshot = draftRef.current;
    if (!sheetId || Object.keys(snapshot).length === 0) return true;
    setState('saving');
    const run = (async () => {
      try {
        await priceSheetService.saveCells(sheetId, Object.values(snapshot));
        await queryClient.invalidateQueries({ queryKey: priceSheetKeys.detail(sheetId) });
        setDraft((d) => {
          const next = settleDraft(d, snapshot);
          draftRef.current = next;
          return next;
        });
        setSavedAt(now());
        setState('saved');
        return true;
      } catch {
        setState('error');
        timer.current = window.setTimeout(() => void save(), RETRY_DELAY_MS);
        return false;
      } finally {
        saving.current = null;
      }
    })();
    saving.current = run;
    return run;
  }, [sheetId, queryClient]);

  const edit = useCallback(
    (patches: PriceCellPatch[]) => {
      setDraft((d) => {
        const next = patches.reduce(addToDraft, d);
        draftRef.current = next;
        return next;
      });
      clearTimer();
      timer.current = window.setTimeout(() => void save(), AUTOSAVE_DELAY_MS);
    },
    [save],
  );

  const pending = Object.keys(draft).length > 0 || state === 'saving';

  // Rời trang khi còn nháp chưa lưu → trình duyệt hỏi xác nhận.
  useEffect(() => {
    if (!pending) return undefined;
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [pending]);

  // Rời Trình nhập trong app → lưu nốt phần còn lại.
  useEffect(
    () => () => {
      clearTimer();
      if (Object.keys(draftRef.current).length > 0) void save();
    },
    [save],
  );

  const saved = useMemo(
    () => new Map((detail?.cells ?? []).map((c) => [cellKey(c.serviceItemId, c.segmentId), c])),
    [detail?.cells],
  );

  const cellAt = useCallback(
    (serviceItemId: Id, segmentId: Id) => {
      const key = cellKey(serviceItemId, segmentId);
      return detail ? mergeCell(detail.sheet, saved.get(key), draft[key]) : undefined;
    },
    [detail, saved, draft],
  );

  const cells = useMemo(() => {
    if (!detail) return [];
    const keys = new Set([...saved.keys(), ...Object.keys(draft)]);
    return [...keys]
      .map((k) => mergeCell(detail.sheet, saved.get(k), draft[k]))
      .filter((c): c is PriceCell => !!c);
  }, [detail, saved, draft]);

  return { cellAt, cells, edit, flush: save, retry: () => void save(), state, savedAt, pending };
}
