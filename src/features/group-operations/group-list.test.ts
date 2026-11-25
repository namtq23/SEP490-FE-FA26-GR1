import { describe, expect, it } from 'vitest';
import { countGroupsByStatus, groupDragAction, groupPartnerOptions, matchesGroupFilter } from './group-list';
import type { Group } from './types';

const group = (over: Partial<Group>): Group => ({
  id: 1,
  name: 'BG-1 · Hạ Long',
  tourId: 1,
  tourName: 'Hạ Long 2N1Đ',
  partnerName: 'Sakura Travel',
  sellerId: 2,
  startDate: '2026-12-10',
  endDate: '2026-12-11',
  isDemo: false,
  quotationId: 10,
  quotationNumber: 'BG-20261201-AB12',
  versionNumber: 1,
  status: 'PREPARING',
  completedAt: null,
  cancelledAt: null,
  cancelReason: null,
  ...over,
});
const none = { search: '', partner: '', from: '', to: '' };

describe('group-list', () => {
  it('tìm không dấu theo tên đoàn, tour, đối tác, số báo giá', () => {
    const g = group({});
    expect(matchesGroupFilter(g, { ...none, search: 'ha long' })).toBe(true);
    expect(matchesGroupFilter(g, { ...none, search: 'sakura' })).toBe(true);
    expect(matchesGroupFilter(g, { ...none, search: 'ab12' })).toBe(true);
    expect(matchesGroupFilter(g, { ...none, search: 'đà nẵng' })).toBe(false);
  });

  it('lọc theo đối tác và khoảng ngày khởi hành', () => {
    const g = group({});
    expect(matchesGroupFilter(g, { ...none, partner: 'Khác' })).toBe(false);
    expect(matchesGroupFilter(g, { ...none, from: '2026-12-10', to: '2026-12-10' })).toBe(true);
    expect(matchesGroupFilter(g, { ...none, from: '2026-12-11' })).toBe(false);
    expect(matchesGroupFilter(g, { ...none, to: '2026-12-09' })).toBe(false);
  });

  it('đếm theo trạng thái và liệt kê đối tác', () => {
    const list = [group({}), group({ id: 2, status: 'DONE', partnerName: 'An Travel' })];
    expect(countGroupsByStatus(list)).toMatchObject({ all: 2, PREPARING: 1, DONE: 1, RUNNING: 0 });
    expect(groupPartnerOptions(list)).toEqual(['An Travel', 'Sakura Travel']);
  });

  it('kéo thả chỉ theo thao tác hợp lệ', () => {
    expect(groupDragAction('PREPARING', 'RUNNING', false)).toMatchObject({ reason: 'none' });
    expect(groupDragAction('PREPARING', 'AWAITING_FEEDBACK', false)).toBeNull();
    expect(groupDragAction('RUNNING', 'PREPARING', false)).toBeNull();
    expect(groupDragAction('AWAITING_FEEDBACK', 'DONE', false)).toMatchObject({ reason: 'required' });
    expect(groupDragAction('AWAITING_FEEDBACK', 'DONE', true)).toMatchObject({ reason: 'optional' });
    expect(groupDragAction('DONE', 'AWAITING_FEEDBACK', true)).toMatchObject({ reason: 'required' });
    expect(groupDragAction('RUNNING', 'CANCELLED', false)).toMatchObject({ destructive: true });
    expect(groupDragAction('CANCELLED', 'PREPARING', false)).toBeNull();
    expect(groupDragAction('DONE', 'DONE', false)).toBeNull();
  });
});
