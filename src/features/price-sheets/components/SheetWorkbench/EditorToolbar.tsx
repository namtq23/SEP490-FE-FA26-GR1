import { Copy, FileDown, FileUp } from 'lucide-react';
import { useRef } from 'react';
import { DisabledReason } from '@/components/common/DisabledReason';
import { Button } from '@/components/ui/button';

interface EditorToolbarProps {
  editable: boolean;
  hasCopySource: boolean;
  busy: boolean;
  onCopy: () => void;
  onImport: (file: File) => void;
  onExport: () => void;
}

/** Công cụ nhập liệu: Sao chép từ mùa… · Nhập Excel · Xuất Excel. Khoá thì chỉ còn Xuất Excel. */
export function EditorToolbar(p: EditorToolbarProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  return (
    <div className="flex flex-wrap items-center gap-2">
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
