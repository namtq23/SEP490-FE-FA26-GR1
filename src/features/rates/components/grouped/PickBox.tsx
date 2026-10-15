import { Checkbox } from '@/components/ui/checkbox';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

interface PickBoxProps {
  checked: boolean;
  /** Đã đủ số mục so sánh → ô chưa chọn bị khoá kèm tooltip. */
  full: boolean;
  max: number;
  label: string;
  onToggle: () => void;
}

/** Ô chọn so sánh (không nằm trong thứ tự Tab — dòng nhận `Space`). */
export function PickBox({ checked, full, max, label, onToggle }: PickBoxProps) {
  const disabled = full && !checked;
  const box = (
    <Checkbox
      tabIndex={-1}
      aria-label={label}
      checked={checked}
      disabled={disabled}
      onCheckedChange={onToggle}
    />
  );
  if (!disabled) return box;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex">{box}</span>
      </TooltipTrigger>
      <TooltipContent>So sánh tối đa {max} mục</TooltipContent>
    </Tooltip>
  );
}
