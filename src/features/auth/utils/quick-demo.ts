/** Tài khoản hiện ở "Tài khoản demo nhanh" ngoài isDemoPrimary: NV Nhà hàng–Cảnh điểm, QL + NV Xe–Visa. */
export const EXTRA_QUICK_DEMO_IDS = ['u-mai', 'u-hung', 'u-duc'];

export const isQuickDemo = (u: { id: string; isDemoPrimary?: boolean }) =>
  !!u.isDemoPrimary || EXTRA_QUICK_DEMO_IDS.includes(u.id);
