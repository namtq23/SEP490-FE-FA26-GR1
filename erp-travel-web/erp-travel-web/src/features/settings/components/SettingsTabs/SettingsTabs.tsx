import { RouteTabs } from '@/components/common/RouteTabs';

/** Cấu hình: Mùa · Phân khúc thị trường · Hạng sao. */
export function SettingsTabs() {
  return (
    <RouteTabs
      label="Cấu hình"
      tabs={[
        { to: '/settings/seasons', label: 'Mùa' },
        { to: '/settings/segments', label: 'Phân khúc thị trường' },
        { to: '/settings/star-tiers', label: 'Hạng sao' },
      ]}
    />
  );
}
