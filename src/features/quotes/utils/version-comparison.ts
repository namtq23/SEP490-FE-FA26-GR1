import type {
  BackendQuotationDetail as Detail,
  BackendQuotationItem as Item,
} from '../services/quotation-detail.api';

export type DiffKind = 'added' | 'removed' | 'changed' | 'unchanged';
type Value = string | number | boolean | null | undefined;
export interface ComparedField {
  key: string;
  label: string;
  before: Value;
  after: Value;
  changed: boolean;
  money?: boolean;
}
export interface ComparedLine {
  before?: Item;
  after?: Item;
  kind: DiffKind;
  matching: 'name' | 'resource' | 'position' | 'none';
  fields: ComparedField[];
}
const text = (value: string | null | undefined) =>
  (value ?? '').trim().toLocaleLowerCase().replace(/\s+/g, ' ');
const category = (i: Item) => i.serviceCategory ?? '';
const same = (a: Value, b: Value) =>
  typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) < 0.000001 : (a ?? null) === (b ?? null);
const definitions: { key: keyof Item; label: string; money?: boolean }[] = [
  { key: 'name', label: 'Dịch vụ' },
  { key: 'dayNumber', label: 'Ngày' },
  { key: 'itemOrder', label: 'Thứ tự' },
  { key: 'serviceCategory', label: 'Loại dịch vụ' },
  { key: 'supplierName', label: 'Nhà cung cấp' },
  { key: 'supplierId', label: 'Mã NCC' },
  { key: 'quantity', label: 'Số lượng' },
  { key: 'unit', label: 'Đơn vị' },
  { key: 'occurrenceCount', label: 'Số lần / đêm' },
  { key: 'supplierFocQuantity', label: 'FOC NCC' },
  { key: 'focMode', label: 'Chế độ FOC NCC' },
  { key: 'costQuantity', label: 'SL tính vốn' },
  { key: 'saleQuantity', label: 'SL tính bán' },
  { key: 'baseCostUnitPrice', label: 'Giá vốn gốc (trước quy tắc)', money: true },
  { key: 'costUnitPrice', label: 'Giá vốn / đơn vị', money: true },
  { key: 'adjustmentCount', label: 'Số quy tắc giá áp dụng' },
  { key: 'salePriceMode', label: 'Chế độ giá bán' },
  { key: 'markupPercent', label: 'Markup riêng (%)' },
  { key: 'unitPrice', label: 'Giá bán / đơn vị', money: true },
  { key: 'costTotalAmount', label: 'Tổng vốn', money: true },
  { key: 'totalAmount', label: 'Thành tiền', money: true },
  // E1-06: phụ thu phòng đơn theo dòng lưu trú (cộng vào tổng).
  { key: 'singleRoomCount', label: 'Số phòng đơn' },
  { key: 'singleSupplementOverride', label: 'Phụ thu phòng đơn nhập tay', money: true },
  { key: 'singleSupplementTotal', label: 'Phụ thu phòng đơn', money: true },
  { key: 'priceSource', label: 'Nguồn giá' },
  { key: 'servicePriceId', label: 'Mã giá kho' },
  { key: 'sourceUnitPrice', label: 'Giá nguồn' },
  { key: 'sourceCurrencyCode', label: 'Tiền tệ nguồn' },
  { key: 'conversionRate', label: 'Hệ số quy đổi' },
  { key: 'isApplied', label: 'Được tính vào báo giá' },
  { key: 'description', label: 'Ghi chú' },
];
const memberships = (d: Detail, i?: Item) =>
  i
    ? d.options
        .filter((o) => i.optionIds.includes(o.id))
        .map((o) => `${o.code}: ${o.name}${o.isSelected ? ' (đang chọn)' : ''}`)
        .sort()
        .join('; ')
    : undefined;

/** IDs of quotation/tour items change on cloning; never use them as cross-version identities. */
export function compareQuotationVersions(before: Detail, after: Detail): ComparedLine[] {
  if (before.quotationNumber !== after.quotationNumber)
    throw new Error('Chỉ so sánh hai phiên bản của cùng một báo giá.');
  const left = before.items,
    right = after.items;
  const pairs = new Map<number, { index: number; matching: ComparedLine['matching'] }>();
  const used = new Set<number>();
  function match(key: (i: Item) => string | null, matching: ComparedLine['matching'], unique: boolean) {
    const a = new Map<string, number[]>(),
      b = new Map<string, number[]>();
    left.forEach((i, n) => {
      const k = key(i);
      if (k !== null && !pairs.has(n)) a.set(k, [...(a.get(k) ?? []), n]);
    });
    right.forEach((i, n) => {
      const k = key(i);
      if (k !== null && !used.has(n)) b.set(k, [...(b.get(k) ?? []), n]);
    });
    for (const [k, ls] of a) {
      const rs = b.get(k) ?? [];
      if (unique && (ls.length !== 1 || rs.length !== 1)) continue;
      ls.sort((a, b) => left[a].itemOrder - left[b].itemOrder);
      rs.sort((a, b) => right[a].itemOrder - right[b].itemOrder);
      ls.slice(0, rs.length).forEach((l, n) => {
        pairs.set(l, { index: rs[n], matching: ls.length > 1 || rs.length > 1 ? 'position' : matching });
        used.add(rs[n]);
      });
    }
  }
  match((i) => JSON.stringify([i.dayNumber ?? null, category(i), text(i.name)]), 'name', false);
  match((i) => JSON.stringify([category(i), text(i.name)]), 'name', true);
  match(
    (i) => (i.servicePriceId ? JSON.stringify([category(i), i.dayNumber ?? null, i.servicePriceId]) : null),
    'resource',
    true,
  );
  // Best-effort fallback for replacing/renaming a service. The UI explicitly marks this pairing.
  match((i) => JSON.stringify([category(i), i.dayNumber ?? null, i.itemOrder]), 'position', true);
  const result: ComparedLine[] = [];
  function line(a: Item | undefined, b: Item | undefined, matching: ComparedLine['matching']): ComparedLine {
    const fields: ComparedField[] = definitions.map(({ key, label, money }) => ({
      key,
      label,
      money,
      before: a?.[key] as Value,
      after: b?.[key] as Value,
      changed: !same(a?.[key] as Value, b?.[key] as Value),
    }));
    const x = memberships(before, a),
      y = memberships(after, b);
    fields.push({ key: 'options', label: 'Phương án', before: x, after: y, changed: !same(x, y) });
    return {
      before: a,
      after: b,
      matching,
      fields,
      kind: !a ? 'added' : !b ? 'removed' : fields.some((f) => f.changed) ? 'changed' : 'unchanged',
    };
  }
  left.forEach((a, n) => {
    const pair = pairs.get(n);
    result.push(line(a, pair ? right[pair.index] : undefined, pair?.matching ?? 'none'));
  });
  right.forEach((b, n) => {
    if (!used.has(n)) result.push(line(undefined, b, 'none'));
  });
  return result.sort(
    (a, b) =>
      ((a.after ?? a.before)!.dayNumber ?? 0) - ((b.after ?? b.before)!.dayNumber ?? 0) ||
      (a.after ?? a.before)!.itemOrder - (b.after ?? b.before)!.itemOrder,
  );
}

export function compareQuotationHeaders(a: Detail, b: Detail): ComparedField[] {
  const fields: { key: keyof Detail; label: string }[] = [
    { key: 'partnerName', label: 'Đối tác' },
    { key: 'tourName', label: 'Tour' },
    { key: 'startDate', label: 'Khởi hành' },
    { key: 'endDate', label: 'Kết thúc' },
    { key: 'payingGuestCount', label: 'Khách trả tiền' },
    { key: 'focGuestCount', label: 'FOC đoàn' },
    { key: 'currencyCode', label: 'Tiền tệ' },
    { key: 'exchangeRate', label: 'Tỷ giá' },
    { key: 'markupPercent', label: 'Markup chung (%)' },
    { key: 'pricingDate', label: 'Ngày mốc quy tắc giá' },
    { key: 'isNoShopping', label: 'No-shopping' },
    { key: 'validUntil', label: 'Hạn báo giá' },
  ];
  return fields
    .map(({ key, label }) => ({
      key,
      label,
      before: a[key] as Value,
      after: b[key] as Value,
      changed: !same(a[key] as Value, b[key] as Value),
    }))
    .filter((f) => f.changed);
}
