import { FilePlus2, MapPlus, PlusCircle } from 'lucide-react';
import { useNavigate } from 'react-router';
import { CommandEmpty, CommandGroup, CommandItem, CommandList } from '@/components/ui/command';
import { useLanguage } from '@/lib/i18n';
import { matchesSearch } from '@/lib/text-search';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { NAV_GROUPS } from '@/app/router/nav-config';

/**
 * Kết quả ô tìm sidebar (phím /): đi nhanh tới trang (đúng menu theo quyền) + vài lệnh tạo mới. Không tìm dữ liệu
 * (NCC, bảng giá, báo giá) — mỗi trang có ô tìm riêng, tìm ở đó đúng ngữ cảnh và đỡ rối.
 */
export function CommandResults({ search, onDone }: { search: string; onDone: () => void }) {
  const navigate = useNavigate();
  const { can, user } = usePermissions();
  const { t } = useLanguage();

  const go = (to: string) => {
    onDone();
    void navigate(to);
  };

  const actions = [
    { key: 'new-quote', label: 'Tạo báo giá', to: '/quotes/new', icon: FilePlus2, show: can('quotes.edit') },
    { key: 'new-tour', label: 'Tạo chương trình', to: '/tours/new', icon: MapPlus, show: can('quotes.edit') },
    {
      key: 'new-sheet',
      label: 'Tạo bảng giá',
      to: '/price-sheets/new',
      icon: PlusCircle,
      show: can('price_sheets.edit'),
    },
  ].filter((a) => a.show && matchesSearch(`${a.label} ${a.key}`, search));

  const groups = NAV_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter(
      (item) => item.visible(can, user) && matchesSearch(`${t.nav.items[item.key] ?? item.label} ${item.key}`, search),
    ),
  })).filter((group) => group.items.length > 0);

  return (
    <CommandList>
      {actions.length === 0 && groups.length === 0 && <CommandEmpty>Không có trang phù hợp.</CommandEmpty>}
      {actions.length > 0 && (
        <CommandGroup heading="Tạo mới">
          {actions.map((a) => (
            <CommandItem key={a.key} value={`${a.label} ${a.key}`} onSelect={() => go(a.to)}>
              <a.icon aria-hidden /> {a.label}
            </CommandItem>
          ))}
        </CommandGroup>
      )}
      {groups.map((group) => (
        <CommandGroup key={group.key} heading={t.nav.groups[group.key]}>
          {group.items.map((item) => {
            const label = t.nav.items[item.key] ?? item.label;
            return (
              <CommandItem
                key={item.key}
                value={`${label} ${item.label} ${item.key}`}
                onSelect={() => go(item.to(can))}
              >
                <item.icon aria-hidden /> {label}
              </CommandItem>
            );
          })}
        </CommandGroup>
      ))}
    </CommandList>
  );
}
