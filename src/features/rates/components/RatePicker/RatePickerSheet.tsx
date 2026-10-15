import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { RatePicker } from './RatePicker';
import type { RatePickerProps } from './types';

interface RatePickerSheetProps extends RatePickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Tiêu đề, vd "Kho giá". */
  title?: string;
  /** Mô tả ngữ cảnh, vd "Ngày 3 · Đà Nẵng · 12/12/2026 · Đông Á". */
  description?: string;
}

/** Ngăn Kho giá (price-drawer): Sheet phải 720px bọc RatePicker. Chọn xong → `onAdd`, ngăn đóng. */
export function RatePickerSheet({
  open,
  onOpenChange,
  title = 'Kho giá',
  description,
  ...picker
}: RatePickerSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="drawer" className="gap-0">
        <SheetHeader className="border-b border-rule">
          <SheetTitle className="font-serif text-section">{title}</SheetTitle>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>
        <div className="flex min-h-0 flex-1 flex-col p-4">
          <RatePicker
            {...picker}
            onCancel={picker.onCancel ?? (() => onOpenChange(false))}
            onAdd={(entries) => {
              picker.onAdd(entries);
              onOpenChange(false);
            }}
          />
        </div>
      </SheetContent>
    </Sheet>
  );
}
