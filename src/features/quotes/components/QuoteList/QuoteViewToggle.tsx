import { Columns3, List } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export type QuoteListMode = 'table' | 'board';

interface QuoteViewToggleProps {
  value: QuoteListMode;
  onChange: (mode: QuoteListMode) => void;
}

/** Chế độ xem danh sách báo giá: "Danh sách" (bảng, mặc định) · "Bảng tiến trình" (board theo trạng thái). */
export function QuoteViewToggle({ value, onChange }: QuoteViewToggleProps) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      size="sm"
      value={value}
      onValueChange={(v) => v && onChange(v as QuoteListMode)}
      aria-label="Chế độ xem báo giá"
    >
      <ToggleGroupItem value="table" className="gap-1.5 px-3">
        <List aria-hidden />
        Danh sách
      </ToggleGroupItem>
      <ToggleGroupItem value="board" className="gap-1.5 px-3">
        <Columns3 aria-hidden />
        Bảng tiến trình
      </ToggleGroupItem>
    </ToggleGroup>
  );
}
