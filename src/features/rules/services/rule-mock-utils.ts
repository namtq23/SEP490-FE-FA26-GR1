import { MockError } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import { dbCatalogNames, dbSupplierName, ruleDiffFields } from '../utils/rule-audit';
import { validateRule, type RuleDraft } from '../utils/rule-validation';

/** Chặn ghi khi quy tắc không hợp lệ (cùng bộ kiểm tra với form). */
export function assertValid(draft: RuleDraft): void {
  const errors = Object.values(validateRule(draft));
  if (errors.length) throw new MockError(errors[0]);
}

/** Mã tăng dần: QT-001, NL-001, DC-001. */
export function nextCode(db: MockDb, counter: string, prefix: string): string {
  return `${prefix}-${String(mockStore.nextCounter(db, counter)).padStart(3, '0')}`;
}

/** Trường so khi ghi nhật ký, tên danh mục lấy từ kho. */
export const ruleFields = (db: MockDb) => ruleDiffFields(dbCatalogNames(db), dbSupplierName(db));
