/** Tab của Hồ sơ NCC 360° (ghi lên URL `?tab=`). Khảo sát chỉ có với khách sạn. */
export const PROFILE_TABS = [
  'overview',
  'market',
  'services',
  'contracts',
  'prices',
  'sheets',
  'surveys',
  'contacts',
] as const;
export type ProfileTab = (typeof PROFILE_TABS)[number];

export const PROFILE_TAB_LABELS: Record<ProfileTab, string> = {
  market: 'Khách nói gì',
  overview: 'Tổng quan',
  services: 'Dịch vụ',
  contracts: 'Hợp đồng',
  prices: 'Giá & lịch sử',
  sheets: 'Bảng giá',
  surveys: 'Khảo sát',
  contacts: 'Liên hệ',
};

export function isProfileTab(value: string | null): value is ProfileTab {
  return (PROFILE_TABS as readonly string[]).includes(value ?? '');
}
