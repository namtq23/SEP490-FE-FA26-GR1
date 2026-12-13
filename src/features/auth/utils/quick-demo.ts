/** Tài khoản demo nhanh: quản trị, tổng quản, trưởng BP thị trường, sale và quản lý lưu trú/nhà hàng–cảnh điểm. */
export const QUICK_DEMO_IDS = [
  'u-quan',
  'u-tuan',
  'u-hoa',
  'u-thuha',
  'u-linh',
  'u-minh',
  'u-hang',
] as const;

export const isQuickDemo = (u: { id: string }) =>
  (QUICK_DEMO_IDS as readonly string[]).includes(u.id);
