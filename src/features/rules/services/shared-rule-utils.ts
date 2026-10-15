import { byId, MockError } from '@/mocks/mock-utils';
import type { MockDb } from '@/mocks/db.types';
import type { SharedRule, SharedRuleStatus } from './rule.types';

export const SHARED_STATUS_LABEL: Record<SharedRuleStatus, string> = {
  draft: 'Nháp',
  pending: 'Chờ duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
};

export function sharedById(db: MockDb, id: string, expected: SharedRuleStatus): SharedRule {
  const rule = byId(db.sharedRules, id, 'quy tắc dùng chung');
  if (rule.status !== expected)
    throw new MockError('Trạng thái quy tắc đã thay đổi — tải lại trang', 'stale');
  return rule;
}

export const statusChange = (before: SharedRuleStatus, after: SharedRuleStatus) => [
  { field: 'Trạng thái', before: SHARED_STATUS_LABEL[before], after: SHARED_STATUS_LABEL[after] },
];
