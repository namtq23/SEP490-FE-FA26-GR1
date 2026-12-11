import { RouteTabs } from '@/components/common/RouteTabs';
import { usePermissions } from '@/features/auth/hooks/use-permissions';

/** Cấu hình: Mùa · Phân khúc thị trường · Hạng sao · Tỷ giá · Loại hợp đồng · Loại xe · Loại visa · Miễn visa · Feedback (cần catalog.view) · Hình nền (mọi vai trò). */
export function SettingsTabs() {
  const { can } = usePermissions();
  const noCatalog = !can('catalog.view');
  return (
    <RouteTabs
      label="Cấu hình"
      tabs={[
        { to: '/settings/seasons', label: 'Mùa', hidden: noCatalog },
        { to: '/settings/segments', label: 'Phân khúc thị trường', hidden: noCatalog },
        { to: '/settings/star-tiers', label: 'Hạng sao', hidden: noCatalog },
        { to: '/settings/exchange-rates', label: 'Tỷ giá', hidden: noCatalog },
        { to: '/settings/contract-kinds', label: 'Loại hợp đồng', hidden: noCatalog },
        { to: '/settings/vehicle-types', label: 'Loại xe', hidden: noCatalog },
        { to: '/settings/visa-types', label: 'Loại visa', hidden: noCatalog },
        { to: '/settings/visa-exemptions', label: 'Miễn visa', hidden: noCatalog },
        { to: '/settings/feedback', label: 'Feedback', hidden: noCatalog },
        { to: '/settings/backdrop', label: 'Hình nền' },
      ]}
    />
  );
}
