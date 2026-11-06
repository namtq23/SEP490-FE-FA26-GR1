import type { MockDb } from '@/mocks/db.types';
import type { DiffField } from '@/features/admin/utils/audit-diff';
import {
  RULE_KIND_LABELS,
  type PriceException,
  type PriceRule,
  type SharedRule,
} from '../services/rule.types';
import {
  catalogNames,
  describeConditions,
  ruleValueText,
  serviceTypesText,
  validityText,
  type CatalogName,
} from './rule-format';

type AnyRule = Pick<
  PriceRule | PriceException | SharedRule,
  | 'name'
  | 'kind'
  | 'value'
  | 'serviceTypes'
  | 'conditions'
  | 'validFrom'
  | 'validTo'
  | 'focPolicy'
  | 'minNights'
> & { documentRef?: string; supplierId?: string };

/** Trường so khi ghi nhật ký quy tắc (Tên · Loại · Giá trị · Áp lên · Điều kiện · Hiệu lực · Căn cứ). */
export function ruleDiffFields(
  name: CatalogName,
  supplierName?: (id: string) => string,
): DiffField<AnyRule>[] {
  return [
    { label: 'Tên', get: (r) => r.name },
    { label: 'Loại', get: (r) => RULE_KIND_LABELS[r.kind] },
    { label: 'Giá trị', get: (r) => ruleValueText(r) },
    { label: 'Áp lên', get: (r) => serviceTypesText(r.serviceTypes) },
    { label: 'Điều kiện', get: (r) => describeConditions(r.conditions, name) },
    { label: 'Hiệu lực', get: (r) => validityText(r) },
    {
      label: 'Nhà cung cấp',
      get: (r) => (r.supplierId && supplierName ? supplierName(r.supplierId) : undefined),
    },
    { label: 'Căn cứ', get: (r) => r.documentRef },
  ];
}

/** Tên danh mục lấy từ kho (dùng ở mock khi ghi nhật ký). */
export function dbCatalogNames(db: Readonly<MockDb>): CatalogName {
  return catalogNames({
    starTiers: db.starTiers,
    segments: db.segments,
    seasons: db.seasons,
    regions: db.regions,
    vehicleRegions: db.vehicleRegions,
  });
}

export function dbSupplierName(db: Readonly<MockDb>) {
  return (id: string) => db.suppliers.find((s) => s.id === id)?.name ?? id;
}
