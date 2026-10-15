import { isWithin } from '@/lib/dates';
import type { ISODate } from '@/types/common';

/**
 * Sự kiện dùng trong điều kiện quy tắc ("Sự kiện thuộc Tết Nguyên đán").
 * Danh sách cố định cho bản demo; mỗi sự kiện có các khoảng ngày theo năm.
 */
export interface RuleEvent {
  id: string;
  name: string;
  ranges: { from: ISODate; to: ISODate }[];
}

export const RULE_EVENTS: RuleEvent[] = [
  {
    id: 'noel',
    name: 'Giáng sinh – Năm mới',
    ranges: [
      { from: '2026-12-24', to: '2027-01-01' },
      { from: '2027-12-24', to: '2028-01-01' },
    ],
  },
  {
    id: 'tet',
    name: 'Tết Nguyên đán',
    ranges: [
      { from: '2027-02-04', to: '2027-02-11' },
      { from: '2028-01-24', to: '2028-01-31' },
    ],
  },
  { id: 'le-30-4', name: 'Lễ 30/4 – 1/5', ranges: [{ from: '2027-04-30', to: '2027-05-03' }] },
  {
    id: 'quoc-khanh',
    name: 'Quốc khánh 2/9',
    ranges: [
      { from: '2026-08-29', to: '2026-09-02' },
      { from: '2027-08-30', to: '2027-09-02' },
    ],
  },
  {
    id: 'diff',
    name: 'Lễ hội pháo hoa Đà Nẵng (DIFF)',
    ranges: [{ from: '2027-06-05', to: '2027-07-10' }],
  },
];

export function eventName(id: string): string {
  return RULE_EVENTS.find((e) => e.id === id)?.name ?? id;
}

/** Ngày có thuộc một trong các sự kiện `ids` không. */
export function dateInEvents(ids: string[], date: ISODate): boolean {
  return RULE_EVENTS.some((e) => ids.includes(e.id) && e.ranges.some((r) => isWithin(date, r.from, r.to)));
}
