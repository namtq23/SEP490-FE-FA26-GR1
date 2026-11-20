import { useCallback, useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { tourQuotationService, type QuoteDraftPayload } from '../services/tour-quotation.api';

const AUTOSAVE_MS = 2000;

export const quoteDraftKeys = {
  all: (userId?: string) => ['quote-drafts', userId] as const,
  tour: (userId: string | undefined, tourId: string) => ['quote-drafts', userId, 'tour', tourId] as const,
};

/** Danh sách form đang nhập dở của tôi (Báo giá → Nháp). */
export function useQuoteDrafts() {
  const { user } = usePermissions();
  return useQuery({
    queryKey: quoteDraftKeys.all(user?.id),
    queryFn: () => tourQuotationService.drafts(),
    enabled: !!user,
  });
}

/**
 * Nháp form "Tạo báo giá cho đoàn" trên server: tự lưu 2 giây sau lần sửa cuối, lưu ngay khi rời
 * trang, có nút lưu tay. Khi đã có nháp cũ, chờ người dùng chọn Tiếp tục / Bắt đầu mới rồi mới tự
 * lưu (để không ghi đè nháp cũ ngoài ý muốn).
 */
export function useQuoteDraft(tourId: string, collect: () => QuoteDraftPayload) {
  const { user } = usePermissions();
  const cache = useQueryClient();
  const existing = useQuery({
    queryKey: quoteDraftKeys.tour(user?.id, tourId),
    queryFn: () => tourQuotationService.draft(tourId),
    enabled: !!user && !!tourId,
    staleTime: Infinity,
  });
  const [decision, setDecision] = useState<'pending' | 'resumed' | 'fresh'>('pending');
  const [dirty, setDirty] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const collectRef = useRef(collect);
  collectRef.current = collect;
  const timer = useRef<number | undefined>(undefined);
  const hasOld = !!existing.data;
  const blocked = existing.isPending || (hasOld && decision === 'pending');

  const save = useMutation({
    mutationFn: () => tourQuotationService.saveDraft(tourId, collectRef.current()),
    onSuccess: (draft) => {
      setDirty(false);
      setSavedAt(draft.updatedAt);
      void cache.invalidateQueries({ queryKey: quoteDraftKeys.all(user?.id), exact: true });
    },
  });
  const saveRef = useRef(save.mutate);
  saveRef.current = save.mutate;

  const markDirty = useCallback(() => {
    setDirty(true);
    window.clearTimeout(timer.current);
    if (blocked) return;
    timer.current = window.setTimeout(() => saveRef.current(), AUTOSAVE_MS);
  }, [blocked]);

  // Rời trang trong app khi còn thay đổi chưa lưu → lưu ngay (không chờ hẹn giờ).
  const pending = useRef({ dirty, blocked });
  pending.current = { dirty, blocked };
  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      if (pending.current.dirty && !pending.current.blocked)
        void tourQuotationService.saveDraft(tourId, collectRef.current()).catch(() => undefined);
    },
    [tourId],
  );
  // Đóng tab / tải lại khi chưa kịp lưu → trình duyệt hỏi lại.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  return {
    /** Nháp cũ đang chờ người dùng chọn Tiếp tục / Bắt đầu mới. */
    offer: hasOld && decision === 'pending' ? existing.data! : null,
    loading: existing.isPending,
    resume: () => setDecision('resumed'),
    startFresh: () => {
      setDecision('fresh');
      void tourQuotationService.removeDraft(tourId).then(() => {
        cache.setQueryData(quoteDraftKeys.tour(user?.id, tourId), null);
        void cache.invalidateQueries({ queryKey: quoteDraftKeys.all(user?.id), exact: true });
      });
    },
    markDirty,
    saveNow: () => {
      window.clearTimeout(timer.current);
      save.mutate();
    },
    /** Xoá nháp trên server và dừng tự lưu (dùng trước khi rời form). */
    discard: async () => {
      window.clearTimeout(timer.current);
      setDirty(false);
      pending.current = { dirty: false, blocked: true };
      setDecision('fresh');
      await tourQuotationService.removeDraft(tourId);
      cache.setQueryData(quoteDraftKeys.tour(user?.id, tourId), null);
      void cache.invalidateQueries({ queryKey: quoteDraftKeys.all(user?.id), exact: true });
    },
    /** Đã có nháp trên server (vừa lưu hoặc nháp cũ đang dùng). */
    hasSaved: !!existing.data || savedAt !== null,
    /** Sau khi tạo báo giá: BE đã xoá nháp, chỉ dọn trạng thái phía FE. */
    clear: () => {
      window.clearTimeout(timer.current);
      setDirty(false);
      pending.current = { dirty: false, blocked: true };
      cache.setQueryData(quoteDraftKeys.tour(user?.id, tourId), null);
      void cache.invalidateQueries({ queryKey: quoteDraftKeys.all(user?.id), exact: true });
    },
    dirty,
    saving: save.isPending,
    error: save.error,
    savedAt,
    blocked,
  };
}
