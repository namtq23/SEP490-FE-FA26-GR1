import {
  CalendarClock,
  Check,
  CircleDashed,
  CircleSlash,
  Clock,
  Lock,
  Send,
  X,
  type LucideIcon,
} from 'lucide-react';

/**
 * MỘT bảng ánh xạ trạng thái → biến thể (DESIGN.md › "Nhãn trạng thái → biến thể").
 * Phủ mọi nhãn trong state-machines.md. Không truyền màu tay ở nơi dùng.
 */
export type StatusVariant = 'neutral' | 'gold' | 'violet' | 'success' | 'danger' | 'muted' | 'info';

export interface StatusMeta {
  label: string;
  variant: StatusVariant;
  /** Ghi đè icon mặc định của biến thể (vd Bị khoá dùng ổ khoá). */
  icon?: LucideIcon;
}

export const VARIANT_ICONS: Record<StatusVariant, LucideIcon> = {
  neutral: CircleDashed,
  gold: Clock,
  violet: Send,
  success: Check,
  danger: X,
  muted: CircleSlash,
  info: CalendarClock,
};

export const STATUS_MAP = {
  priceSheet: {
    draft: { label: 'Nháp', variant: 'neutral' },
    pending: { label: 'Chờ duyệt', variant: 'gold' },
    approved: { label: 'Đã duyệt', variant: 'success' },
    returned: { label: 'Bị trả về', variant: 'danger' },
    expired: { label: 'Hết hiệu lực', variant: 'muted' },
  },
  rate: {
    valid: { label: 'Còn hiệu lực', variant: 'success' },
    upcoming: { label: 'Sắp áp dụng', variant: 'info' },
    expired: { label: 'Hết hiệu lực', variant: 'muted' },
  },
  quotation: {
    draft: { label: 'Nháp', variant: 'neutral' },
    sent: { label: 'Đã gửi', variant: 'violet' },
    under_review: { label: 'Đang xem xét', variant: 'gold' },
    confirmed: { label: 'Đã xác nhận', variant: 'success' },
    cancelled: { label: 'Huỷ', variant: 'danger' },
  },
  /** Vòng đời đoàn khách (tách khỏi báo giá): Chuẩn bị → Đang chạy → Chờ feedback → Hoàn tất / Huỷ. */
  groupStatus: {
    PREPARING: { label: 'Chuẩn bị', variant: 'gold' },
    RUNNING: { label: 'Đang chạy', variant: 'violet' },
    AWAITING_FEEDBACK: { label: 'Chờ feedback', variant: 'info' },
    DONE: { label: 'Hoàn tất', variant: 'success' },
    CANCELLED: { label: 'Huỷ', variant: 'danger' },
  },
  contract: {
    negotiating: { label: 'Đang đàm phán', variant: 'info' },
    active: { label: 'Hiệu lực', variant: 'success' },
    expiring: { label: 'Sắp hết hạn', variant: 'gold' },
    expired: { label: 'Hết hạn', variant: 'muted' },
  },
  rule: {
    active: { label: 'Đang áp dụng', variant: 'success' },
    paused: { label: 'Tạm tắt', variant: 'muted' },
    expired: { label: 'Hết hạn', variant: 'muted' },
  },
  sharedRule: {
    draft: { label: 'Nháp', variant: 'neutral' },
    pending: { label: 'Chờ duyệt', variant: 'gold' },
    approved: { label: 'Đã duyệt', variant: 'success' },
    rejected: { label: 'Từ chối', variant: 'danger' },
  },
  survey: {
    draft: { label: 'Nháp', variant: 'neutral' },
    submitted: { label: 'Hoàn thành', variant: 'success' },
    reviewed: { label: 'Hoàn thành', variant: 'success' },
  },
  surveyVerdict: {
    recommended: { label: 'Khuyến nghị', variant: 'success' },
    conditional: { label: 'Có điều kiện', variant: 'gold' },
    not_recommended: { label: 'Không khuyến nghị', variant: 'danger' },
  },
  /** Nhà cung cấp: `inactive` = Ngừng (giá ẩn khỏi Kho giá, lịch sử giữ nguyên). */
  supplier: {
    active: { label: 'Đang dùng', variant: 'success' },
    inactive: { label: 'Ngừng', variant: 'muted' },
  },
  /** Mục dịch vụ của NCC (hạng phòng, món, tuyến…). */
  serviceItem: {
    active: { label: 'Đang dùng', variant: 'success' },
    inactive: { label: 'Đã ngưng', variant: 'muted' },
  },
  /** Danh mục mùa / phân khúc: `disabled` → Đã tắt (ẩn khỏi mọi bộ chọn). */
  season: {
    active: { label: 'Đang dùng', variant: 'success' },
    disabled: { label: 'Đã tắt', variant: 'muted' },
  },
  segment: {
    active: { label: 'Đang dùng', variant: 'success' },
    disabled: { label: 'Đã tắt', variant: 'muted' },
  },
  user: {
    active: { label: 'Hoạt động', variant: 'success' },
    locked: { label: 'Bị khoá', variant: 'danger', icon: Lock },
    inactive: { label: 'Ngưng hoạt động', variant: 'muted' },
  },
} as const satisfies Record<string, Record<string, StatusMeta>>;

export type StatusEntity = keyof typeof STATUS_MAP;
export type StatusOf<E extends StatusEntity> = keyof (typeof STATUS_MAP)[E] & string;

export function statusMeta<E extends StatusEntity>(entity: E, status: StatusOf<E>): StatusMeta {
  const table = STATUS_MAP[entity] as Record<string, StatusMeta>;
  const key = String(status ?? '');
  return table[key] ?? table[key.toLowerCase()] ?? { label: key || '—', variant: 'muted' };
}

export function statusIcon(meta: StatusMeta): LucideIcon {
  return meta.icon ?? VARIANT_ICONS[meta.variant];
}
