import { useState } from 'react';
import { Button } from '@/components/ui/button';
import type { SavedDraft } from '../services/itinerary-drafts';

/**
 * Nháp đã lưu của yêu cầu. Nháp còn lỗi cứng không tạo được lịch trình nên ẩn mặc định; BE vẫn giữ để đo
 * chất lượng (spec AIT §11: nháp không tự xoá), Sale bấm "Hiện" khi cần xem lại.
 */
export function SavedDraftList({
  drafts,
  disabled,
  onOpen,
}: {
  drafts: SavedDraft[];
  disabled: boolean;
  onOpen: (id: number) => void;
}) {
  const [showBroken, setShowBroken] = useState(false);
  const broken = drafts.filter((d) => (d.violations?.length ?? 0) > 0).length;
  const visible = showBroken ? drafts : drafts.filter((d) => !(d.violations?.length ?? 0));
  return (
    <>
      {visible.map((d) => (
        <Button key={d.id} variant="outline" disabled={disabled} onClick={() => onOpen(d.id)}>
          Mở nháp #{d.id}
          {d.stale ? ' · Yêu cầu đã sửa' : ''}
          {d.violations?.length ? ` · ${d.violations.length} lỗi` : ''}
        </Button>
      ))}
      {broken > 0 && (
        <Button variant="ghost" onClick={() => setShowBroken((v) => !v)}>
          {showBroken ? `Ẩn ${broken} nháp lỗi` : `Hiện ${broken} nháp lỗi`}
        </Button>
      )}
    </>
  );
}
