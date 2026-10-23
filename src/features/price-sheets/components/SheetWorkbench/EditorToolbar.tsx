import { Copy, Eye, FileDown, FileUp, Plus } from 'lucide-react';
import { useRef } from 'react';
import { DisabledReason } from '@/components/common/DisabledReason';
import { Button } from '@/components/ui/button';

interface EditorToolbarProps {
  editable: boolean;
  hasCopySource: boolean;
  busy: boolean;
  /** Số cột con / hàng đang bị bỏ khỏi khung nhìn — >0 thì hiện nút khôi phục. */
  hiddenCount: number;
  onResetHidden: () => void;
  /** Nhãn hàng của loại dịch vụ, vd "Hạng phòng" — null khi không được thêm mục. */
  addItemLabel: string | null;
  onAddItem: () => void;
  onCopy: () => void;
  onImport: (file: File) => void;
  onExport: () => void;
}

/**
 * Công cụ nhập liệu: Hiện lại cột/hàng đã bỏ · Thêm hạng phòng · Sao chép từ mùa… · Nhập Excel · Xuất Excel.
 * Khoá thì chỉ còn Xuất Excel. Giá chung và giá offer đã là hai cột con sẵn trong ma trận nên không
 * còn bộ chọn "cột giá đang nhập".
 */
export function EditorToolbar(p: EditorToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
      {p.hiddenCount > 0 && (
        <Button
          variant="outline"
          size="sm"
          onClick={p.onResetHidden}
          title="Hiện lại toàn bộ cột và hàng đã bỏ khỏi khung nhìn"
        >
          <Eye aria-hidden />
          Hiện lại {p.hiddenCount} cột/hàng
        </Button>
      )}
      {p.addItemLabel && (
        <Button
          variant="outline"
          size="sm"
          disabled={p.busy}
          onClick={p.onAddItem}
          title={`Thêm ${p.addItemLabel.toLowerCase()} mới — hiện ngay thành hàng mới trong ma trận và trong hồ sơ NCC`}
        >
          <Plus aria-hidden />
          Thêm {p.addItemLabel.toLowerCase()}
        </Button>
      )}
      {p.editable && (
        <DisabledReason reason={p.hasCopySource ? null : 'Chưa có mùa nào để sao chép'}>
          <Button variant="outline" size="sm" disabled={!p.hasCopySource || p.busy} onClick={p.onCopy}>
            <Copy aria-hidden />
            Sao chép từ mùa…
          </Button>
        </DisabledReason>
      )}
      {p.editable && (
        <>
          <Button variant="outline" size="sm" disabled={p.busy} onClick={() => fileRef.current?.click()}>
            <FileUp aria-hidden />
            Nhập Excel
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) p.onImport(file);
            }}
          />
        </>
      )}
      <Button variant="outline" size="sm" onClick={p.onExport}>
        <FileDown aria-hidden />
        Xuất Excel
      </Button>
    </div>
  );
}
