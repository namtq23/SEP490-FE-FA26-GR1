import { now } from '@/lib/clock';
import { MockError, newId } from '@/mocks/mock-utils';
import type { MockDb } from '@/mocks/db.types';
import { validatePriceInput } from '../utils/cell-price';
import type { ApprovalHistory, PriceCell, PriceCellPatch, PriceSheet } from './price-sheet.types';

/** Tiện ích ghi của kho mock bảng giá: lịch sử, nhãn, áp patch ô (kiểm tra giá như API thật). */

export function addHistory(db: MockDb, entry: Omit<ApprovalHistory, 'id' | 'at'>): void {
  db.approvalHistory.push({ id: newId('ah'), at: now(), ...entry });
}

export function sheetLabel(db: Readonly<MockDb>, sheet: PriceSheet): string {
  const supplier = db.suppliers.find((s) => s.id === sheet.supplierId)?.name ?? '';
  const season = db.seasons.find((s) => s.id === sheet.seasonId)?.name ?? '';
  return `${supplier} — ${season}`;
}

function assertPrice(value: number | null | undefined, currency: PriceCell['currency']): void {
  if (value === null || value === undefined) return;
  const check = validatePriceInput(value, currency);
  if (!check.ok) throw new MockError(check.message);
}

export function applyPatch(db: MockDb, sheet: PriceSheet, patch: PriceCellPatch): PriceCell {
  [patch.commonPrice, patch.offerPrice, patch.singleSupplement, patch.extraKmPrice].forEach((v) =>
    assertPrice(v, sheet.currency),
  );
  let cell = db.priceCells.find(
    (c) =>
      c.sheetId === sheet.id && c.serviceItemId === patch.serviceItemId && c.segmentId === patch.segmentId,
  );
  if (!cell) {
    cell = {
      id: newId('cell'),
      sheetId: sheet.id,
      serviceItemId: patch.serviceItemId,
      segmentId: patch.segmentId,
      currency: sheet.currency,
      commonPrice: null,
      offerPrice: null,
      singleSupplement: null,
      focPolicy: null,
      extraKmPrice: null,
    };
    db.priceCells.push(cell);
  }
  const { serviceItemId: _i, segmentId: _s, ...fields } = patch;
  void _i;
  void _s;
  Object.assign(cell, Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined)));
  return cell;
}
