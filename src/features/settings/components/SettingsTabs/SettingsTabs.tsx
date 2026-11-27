import { RouteTabs } from '@/components/common/RouteTabs';

/** Cấu hình: Mùa · Phân khúc thị trường · Hạng sao · Tỷ giá · Loại hợp đồng · Loại xe · Loại visa · Miễn visa · Feedback. */
export function SettingsTabs() {
  return (
    <RouteTabs
      label="Cấu hình"
      tabs={[
        { to: '/settings/seasons', label: 'Mùa' },
        { to: '/settings/segments', label: 'Phân khúc thị trường' },
        { to: '/settings/star-tiers', label: 'Hạng sao' },
        { to: '/settings/exchange-rates', label: 'Tỷ giá' },
        { to: '/settings/contract-kinds', label: 'Loại hợp đồng' },
        { to: '/settings/vehicle-types', label: 'Loại xe' },
        { to: '/settings/visa-types', label: 'Loại visa' },
        { to: '/settings/visa-exemptions', label: 'Miễn visa' },
        { to: '/settings/feedback', label: 'Feedback' },
      ]}
    />
  );
}
