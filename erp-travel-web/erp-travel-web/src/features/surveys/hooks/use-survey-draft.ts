import { useCallback, useRef, useState } from 'react';
import type { SurveyDraft } from '../utils/survey-form';

/** Bản nháp phiếu ở client + cờ "có thay đổi chưa lưu" theo số hiệu bản sửa (gõ trong lúc lưu vẫn giữ cờ). */
export function useSurveyDraft(initial: SurveyDraft, initiallyDirty = false) {
  const [draft, setDraft] = useState(initial);
  const [dirty, setDirty] = useState(initiallyDirty);
  const rev = useRef(0);

  const update = useCallback((fn: (d: SurveyDraft) => SurveyDraft) => {
    rev.current += 1;
    setDraft(fn);
    setDirty(true);
  }, []);

  /** Gọi trước khi lưu; trả hàm đánh dấu đã lưu (chỉ xoá cờ nếu không có thay đổi mới trong lúc lưu). */
  const beginSave = useCallback(() => {
    const at = rev.current;
    return () => {
      if (rev.current === at) setDirty(false);
    };
  }, []);

  return { draft, dirty, update, beginSave };
}
