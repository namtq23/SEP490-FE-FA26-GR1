import { groupActions, type GroupAction, type GroupStatus } from './group-status';
import type { Group } from './types';

/** Tab trạng thái của danh sách đoàn (giống tab báo giá): Tất cả + 5 trạng thái. */
export type GroupTab = 'all' | GroupStatus;
export const GROUP_TABS: { value: GroupTab; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'PREPARING', label: 'Chuẩn bị' },
  { value: 'RUNNING', label: 'Đang chạy' },
  { value: 'AWAITING_FEEDBACK', label: 'Chờ feedback' },
  { value: 'DONE', label: 'Hoàn tất' },
  { value: 'CANCELLED', label: 'Huỷ' },
];
export const isGroupTab = (v: string | null): v is GroupTab => GROUP_TABS.some((t) => t.value === v);

export interface GroupListFilter {
  search: string;
  partner: string;
  /** Khoảng ngày khởi hành (YYYY-MM-DD), so với startDate của đoàn. */
  from: string;
  to: string;
}

const norm = (s: string | null | undefined) =>
  (s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Tìm theo tên đoàn, tour, đối tác, số báo giá (không phân biệt dấu). */
export function matchesGroupFilter(g: Group, f: GroupListFilter): boolean {
  if (f.partner && g.partnerName !== f.partner) return false;
  if (f.from && g.startDate < f.from) return false;
  if (f.to && g.startDate > f.to) return false;
  if (f.search) {
    const q = norm(f.search.trim());
    const hay = [g.name, g.tourName, g.partnerName, g.quotationNumber].map(norm).join(' ');
    if (!hay.includes(q)) return false;
  }
  return true;
}

export function countGroupsByStatus(groups: Group[]): Record<GroupTab, number> {
  const counts = Object.fromEntries(GROUP_TABS.map((t) => [t.value, 0])) as Record<GroupTab, number>;
  for (const g of groups) {
    counts.all++;
    counts[g.status]++;
  }
  return counts;
}

export const groupPartnerOptions = (groups: Group[]) =>
  [...new Set(groups.map((g) => g.partnerName).filter((p): p is string => !!p))].sort((a, b) =>
    a.localeCompare(b, 'vi'),
  );

/**
 * Kéo thẻ đoàn từ cột `from` sang `to` trên Kanban: chỉ hợp lệ nếu đúng một thao tác Seller được làm
 * ở trạng thái hiện tại (bước kế tiếp, huỷ, mở lại). `null` = không hợp lệ (vd nhảy bước, kéo về Chuẩn bị).
 */
export function groupDragAction(
  from: GroupStatus,
  to: GroupStatus,
  hasFeedback: boolean,
): GroupAction | null {
  if (from === to) return null;
  return groupActions(from, hasFeedback).find((a) => a.to === to) ?? null;
}
