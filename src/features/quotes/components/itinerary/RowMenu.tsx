import { ArrowRightLeft, Copy, ExternalLink, Eye, Trash2, Pencil } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { RowMenu as CommonRowMenu } from '@/components/common/RowMenu';
import type { RowMenuItem } from '@/components/common/RowMenu';
import type { QuotationDay, QuotationItem } from '../../services/quotation.types';
import { itemNames } from './item-meta';

interface RowMenuProps {
  item: QuotationItem;
  days: QuotationDay[];
  editable: boolean;
  /** Xoá được dù dòng không sửa được (vd dòng visa cũ — UC-D09). Mặc định = editable. */
  removable?: boolean;
  onMove: (dayNo: number) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  /** Xem nhanh NCC (PricePeek của Kho giá) — không rời trang. */
  onPeek: () => void;
  onDetail?: () => void;
  /** Mục thêm trước "Xoá dòng" (vd thao tác theo phương án — #176). */
  extra?: RowMenuItem[];
}

/**
 * Menu ⋯ của dòng lịch trình: "Chuyển sang ngày…" (lối thay kéo thả, WCAG 2.5.7), "Nhân đôi",
 * "Xem nhanh NCC" (Sheet, không rời trang), "Xem ô giá" (mở bảng giá nguồn), "Xoá" (có xác nhận).
 * Báo giá chỉ đọc chỉ còn hai mục xem.
 */
export function RowMenu({
  item,
  days,
  editable,
  removable = editable,
  onMove,
  onDuplicate,
  onRemove,
  onPeek,
  onDetail,
  extra = [],
}: RowMenuProps) {
  const navigate = useNavigate();
  const { can } = usePermissions();
  const [confirm, setConfirm] = useState(false);
  const { primary } = itemNames(item);

  return (
    <>
      <CommonRowMenu
        label={`Thao tác với dòng ${primary}`}
        size="icon-xs"
        items={[
          {
            key: 'detail',
            label: 'Chi tiết dịch vụ',
            icon: Pencil,
            hidden: !editable || !onDetail,
            onSelect: onDetail ?? (() => {}),
          },
          {
            key: 'move',
            label: 'Chuyển sang ngày…',
            icon: ArrowRightLeft,
            hidden: !editable,
            submenu: days
              .filter((d) => d.dayNo !== item.dayNo)
              .map((d) => ({
                key: String(d.dayNo),
                label: `Ngày ${d.dayNo}`,
                detail: d.title || undefined,
                onSelect: () => onMove(d.dayNo),
              })),
          },
          { key: 'duplicate', label: 'Nhân đôi', icon: Copy, hidden: !editable, onSelect: onDuplicate },
          {
            key: 'peek',
            label: item.supplierId ? 'Xem nhanh NCC' : 'Xem nhanh NCC (dòng nhập tay)',
            icon: Eye,
            disabled: !item.supplierId,
            onSelect: onPeek,
          },
          {
            key: 'source',
            label: item.sheetId ? 'Xem ô giá' : 'Xem ô giá (dòng nhập tay)',
            icon: ExternalLink,
            // Sale không có quyền màn Bảng giá: nguồn giá xem ở panel trong form dòng.
            hidden: !can('price_sheets.view'),
            disabled: !item.sheetId,
            onSelect: () => item.sheetId && navigate(`/price-sheets/${item.sheetId}`),
          },
          ...extra.map((e, i) => (i === 0 ? { ...e, separatorBefore: true } : e)),
          {
            key: 'remove',
            label: 'Xoá dòng',
            icon: Trash2,
            destructive: true,
            hidden: !removable,
            separatorBefore: true,
            onSelect: () => setConfirm(true),
          },
        ]}
      />
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Xoá dòng ${primary}?`}
        description={`Dòng ở Ngày ${item.dayNo} sẽ bị bỏ khỏi báo giá; tổng tính lại ngay.`}
        confirmLabel="Xoá dòng"
        destructive
        onConfirm={() => {
          setConfirm(false);
          onRemove();
        }}
      />
    </>
  );
}
