import { FileText } from 'lucide-react';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet';
import { PANEL_STEP, snapPanelWidth, type PanelWidth, type PdfPanelState } from '../../hooks/use-pdf-panel';

/** Lớp độ rộng tĩnh theo bước 5% (không dùng inline style). */
const WIDTH_CLASS: Record<PanelWidth, string> = {
  25: 'w-[25%]',
  30: 'w-[30%]',
  35: 'w-[35%]',
  40: 'w-[40%]',
  45: 'w-[45%]',
  50: 'w-[50%]',
  55: 'w-[55%]',
  60: 'w-[60%]',
};

interface PanelFrameProps {
  /** Có `container` = hàng chứa ma trận + panel (để tính % khi kéo). */
  panel: PdfPanelState;
  /** Nhãn dải dọc khi thu gọn; cũng là tiêu đề Sheet ở màn hẹp. */
  collapsedLabel: string;
  /** Panel trả về không thu gọn được. */
  forceOpen?: boolean;
  /** Đóng Sheet ở màn hẹp khi `forceOpen` (= "Huỷ" của Panel trả về). */
  onClose?: () => void;
  children: ReactNode;
}

/**
 * Khung panel phải (pdf-panel): tay nắm 4px kéo đổi rộng 25–60% (bước 5%), nhấp đúp về mặc định (40% hoặc 35%),
 * phím ←/→ khi tay nắm có focus; thu gọn thành dải dọc 40px. <1280px: nội dung mở trong Sheet phải
 * không modal (ma trận vẫn bấm được để gắn ô khi trả về).
 */
export function PanelFrame(props: PanelFrameProps) {
  const { panel, collapsedLabel, forceOpen } = props;
  const strip = (
    <button
      type="button"
      onClick={() => panel.setCollapsed(false)}
      className="flex w-10 shrink-0 flex-col items-center gap-2 border-l border-rule-strong bg-sheet-2 py-3 text-caption text-ink-2 hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
      aria-label={`Mở ${collapsedLabel} (Alt+P)`}
    >
      <FileText aria-hidden className="size-4" />
      <span className="[writing-mode:vertical-rl]">{collapsedLabel}</span>
    </button>
  );

  if (!panel.docked) {
    const open = forceOpen || !panel.collapsed;
    return (
      <>
        {!forceOpen && strip}
        <Sheet
          modal={false}
          open={open}
          onOpenChange={(next) => {
            if (next) return;
            if (forceOpen) props.onClose?.();
            else panel.setCollapsed(true);
          }}
        >
          {/* Nội dung tự có nút đóng (Thu gọn PDF · Huỷ trả về) → không thêm nút X của Sheet. */}
          <SheetContent
            showCloseButton={false}
            className="w-full gap-0 bg-sheet-2 p-0 sm:max-w-[min(520px,60vw)]"
            onInteractOutside={(e) => e.preventDefault()}
          >
            <SheetTitle className="sr-only">{collapsedLabel}</SheetTitle>
            <SheetDescription className="sr-only">
              Mở cạnh ma trận giá; ma trận vẫn thao tác được.
            </SheetDescription>
            <div className="flex min-h-0 flex-1 flex-col">{props.children}</div>
          </SheetContent>
        </Sheet>
      </>
    );
  }

  if (panel.collapsed && !forceOpen) return strip;
  return <DockedPanel {...props} />;
}

function DockedPanel({ panel, children }: PanelFrameProps) {
  const dragging = useRef(false);
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const box = panel.container?.getBoundingClientRect();
    if (!dragging.current || !box || box.width === 0) return;
    const next = snapPanelWidth(((box.right - e.clientX) / box.width) * 100);
    if (next !== panel.width) panel.setWidth(next);
  };

  return (
    <>
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Đổi rộng khung bên phải (Alt+←/→)"
        aria-valuemin={25}
        aria-valuemax={60}
        aria-valuenow={panel.width}
        tabIndex={0}
        className="w-1 shrink-0 cursor-col-resize touch-none bg-rule-strong transition-colors hover:bg-primary focus-visible:bg-primary focus-visible:outline-none"
        onDoubleClick={panel.reset}
        onPointerDown={(e) => {
          dragging.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={onMove}
        onPointerUp={() => (dragging.current = false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
            e.preventDefault();
            panel.setWidth(panel.width + (e.key === 'ArrowLeft' ? PANEL_STEP : -PANEL_STEP));
          }
        }}
      />
      <aside className={`flex min-h-0 shrink-0 flex-col bg-sheet-2 ${WIDTH_CLASS[panel.width]}`}>
        {children}
      </aside>
    </>
  );
}
