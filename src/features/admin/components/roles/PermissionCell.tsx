import { Lock } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger } from '@/components/ui/select';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  PERMISSION_LEVEL_LABELS,
  PERMISSION_LEVEL_SYMBOL,
  type PermissionLevel,
} from '@/lib/permission-matrix';
import { cn } from '@/lib/utils';

interface PermissionCellProps {
  /** "Quản lý · Danh mục nền" — nhãn đọc màn hình. */
  label: string;
  value: PermissionLevel;
  saved: PermissionLevel;
  options: PermissionLevel[];
  locked?: boolean;
  onChange: (level: PermissionLevel) => void;
}

/** Ô ma trận phân quyền (permission-cell): mono F/E/A/R/—; đổi chưa lưu = nền gold-wash + chấm gold + "E → R". */
export function PermissionCell({ label, value, saved, options, locked, onChange }: PermissionCellProps) {
  const changed = value !== saved;
  const symbol = PERMISSION_LEVEL_SYMBOL[value];
  if (locked) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span
            tabIndex={0}
            className="inline-flex h-10 w-full items-center justify-center gap-1.5 font-mono text-mono text-ink-2 focus-visible:outline-2 focus-visible:outline-ring"
            aria-label={`${label}: ${PERMISSION_LEVEL_LABELS[value]} — khoá`}
          >
            {symbol}
            <Lock aria-hidden className="size-3.5" />
          </span>
        </TooltipTrigger>
        <TooltipContent>Không bỏ được quyền quản trị</TooltipContent>
      </Tooltip>
    );
  }
  return (
    <Select value={value} onValueChange={(v) => onChange(v as PermissionLevel)}>
      <SelectTrigger
        aria-label={`${label}: ${PERMISSION_LEVEL_LABELS[value]}${changed ? ` (đã đổi từ ${PERMISSION_LEVEL_SYMBOL[saved]}, chưa lưu)` : ''}`}
        className={cn(
          'relative h-10 w-full justify-center rounded-none border-0 bg-transparent shadow-none hover:bg-sheet-2 [&>svg:last-child]:hidden',
          value === 'none' ? 'text-ink-3' : 'text-ink',
          changed && 'bg-gold-wash outline outline-1 -outline-offset-1 outline-gold hover:bg-gold-wash',
        )}
      >
        <span className="font-mono text-mono">{symbol}</span>
        {changed && (
          <>
            <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-gold" />
            <span
              aria-hidden
              className="absolute -bottom-2 left-1/2 z-10 -translate-x-1/2 rounded-sm border border-gold bg-sheet px-1 font-mono text-[10px] leading-4 text-gold-ink"
            >
              {PERMISSION_LEVEL_SYMBOL[saved]} → {symbol}
            </span>
          </>
        )}
      </SelectTrigger>
      <SelectContent position="popper" align="center" className="min-w-44">
        {options.map((level) => (
          <SelectItem key={level} value={level}>
            <span className="w-4 font-mono">{PERMISSION_LEVEL_SYMBOL[level]}</span>
            <span className="text-ink-2">{PERMISSION_LEVEL_LABELS[level]}</span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
