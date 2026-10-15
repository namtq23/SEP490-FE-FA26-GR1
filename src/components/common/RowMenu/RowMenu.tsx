import { Lock, MoreHorizontal, type LucideIcon } from 'lucide-react';
import { Fragment } from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';

export interface RowSubmenuItem {
  key: string;
  label: string;
  /** Chữ mờ sau nhãn, vd tên ngày. */
  detail?: string;
  onSelect: () => void;
}

export interface RowMenuItem {
  key: string;
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  /** Bị chặn vì trạng thái → hiện vô hiệu + tooltip lý do (EXPERIENCE › Permission-aware UI). */
  disabledReason?: string;
  /** Vô hiệu, nhãn đã tự nói lý do (vd "Xem ô giá (dòng nhập tay)"). */
  disabled?: boolean;
  destructive?: boolean;
  /** Thiếu quyền → ẩn hẳn. */
  hidden?: boolean;
  separatorBefore?: boolean;
  /** Menu con (vd "Chuyển sang ngày…" — lối thay kéo thả, WCAG 2.5.7). */
  submenu?: RowSubmenuItem[];
}

interface RowMenuProps {
  /** Nhãn ARIA của nút ⋯, vd "Thao tác với Mùa Tết 2027". */
  label: string;
  items: RowMenuItem[];
  size?: 'icon-xs' | 'icon-sm';
}

/** Menu ⋯ cuối dòng. Mục bị chặn vẫn nhận focus để đọc được lý do (tooltip + chữ ẩn). */
export function RowMenu({ label, items, size = 'icon-sm' }: RowMenuProps) {
  const visible = items.filter((i) => !i.hidden);
  if (!visible.length) return null;
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size={size} aria-label={label}>
          <MoreHorizontal aria-hidden />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        {visible.map((item) => (
          <Fragment key={item.key}>
            {item.separatorBefore && <DropdownMenuSeparator />}
            <RowMenuEntry item={item} />
          </Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RowMenuEntry({ item }: { item: RowMenuItem }) {
  const Icon = item.icon;
  if (item.submenu && !item.disabledReason) {
    return (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger disabled={item.disabled || !item.submenu.length}>
          {Icon && <Icon aria-hidden />}
          {item.label}
        </DropdownMenuSubTrigger>
        <DropdownMenuSubContent>
          {item.submenu.map((sub) => (
            <DropdownMenuItem key={sub.key} onSelect={sub.onSelect}>
              {sub.label}
              {sub.detail && <span className="text-ink-3"> · {sub.detail}</span>}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    );
  }
  if (item.disabledReason) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuItem
            aria-disabled
            className="text-ink-3 focus:bg-sheet-2 focus:text-ink-3"
            onSelect={(e) => e.preventDefault()}
          >
            {Icon && <Icon aria-hidden />}
            <span className="flex-1">{item.label}</span>
            <Lock aria-hidden className="size-3.5" />
            <span className="sr-only">— {item.disabledReason}</span>
          </DropdownMenuItem>
        </TooltipTrigger>
        <TooltipContent side="left" className="max-w-64">
          {item.disabledReason}
        </TooltipContent>
      </Tooltip>
    );
  }
  return (
    <DropdownMenuItem
      variant={item.destructive ? 'destructive' : 'default'}
      disabled={item.disabled}
      onSelect={() => item.onSelect?.()}
    >
      {Icon && <Icon aria-hidden />}
      {item.label}
    </DropdownMenuItem>
  );
}
