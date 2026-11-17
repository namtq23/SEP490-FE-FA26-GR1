import legacyData from '../data/vietnam-areas/legacy.json';
import currentData from '../data/vietnam-areas/current.json';
import crosswalk from '../data/vietnam-areas/crosswalk.json';
import type { SupplierChoice } from '../services/tour-resources.api';

export type AddressMode = 'current' | 'legacy';
type SupplierArea = { province: string; district?: string; locality?: string };
export type AreaFilter = SupplierArea & { mode: AddressMode };
type AreaUnit = { code: string; name: string };
type LegacyDistrict = AreaUnit & { wards: AreaUnit[] };

export function normalizeAddress(value: string) {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .trim()
    .replace(/\s+/g, ' ');
}

const byCode = <T extends AreaUnit>(units: T[]) => new Map(units.map((unit) => [unit.code, unit]));
const sortByName = <T extends AreaUnit>(units: T[]) =>
  units.toSorted((a, b) => a.name.localeCompare(b.name, 'vi', { numeric: true }));

const legacyProvinces = byCode(legacyData);
const currentProvinces = byCode(currentData);
const provinceChoices = { legacy: sortByName(legacyData), current: sortByName(currentData) };
const legacyDistricts = legacyData.flatMap((province) =>
  province.districts.map((district) => ({ ...district, province: province.code })),
);
const districtIndex = byCode(legacyDistricts);
const oldWardAreas = new Map<string, SupplierArea>(
  legacyDistricts.flatMap((district) =>
    district.wards.map((ward) => [
      ward.code,
      { province: district.province, district: district.code, locality: ward.code },
    ]),
  ),
);
const currentWardAreas = new Map<string, SupplierArea>(
  currentData.flatMap((province) =>
    province.wards.map((ward) => [ward.code, { province: province.code, locality: ward.code }]),
  ),
);
const provinceTargets: Readonly<Record<string, string | undefined>> = crosswalk.provinces;
const wardTargets: Readonly<Record<string, string[] | undefined>> = crosswalk.wards;
const oldProvincesByCurrent = new Map<string, SupplierArea[]>();
const oldWardsByCurrent = new Map<string, SupplierArea[]>();
function addOrigin(index: Map<string, SupplierArea[]>, code: string, area: SupplierArea) {
  const origins = index.get(code);
  if (origins) origins.push(area);
  else index.set(code, [area]);
}
for (const [oldCode, newCode] of Object.entries(crosswalk.provinces))
  addOrigin(oldProvincesByCurrent, newCode, { province: oldCode });
for (const [oldCode, newCodes] of Object.entries(crosswalk.wards)) {
  const oldArea = oldWardAreas.get(oldCode);
  if (oldArea) for (const newCode of newCodes) addOrigin(oldWardsByCurrent, newCode, oldArea);
}

export function areaChoices(filter: AreaFilter) {
  const legacyProvince = legacyProvinces.get(filter.province);
  const districts = filter.mode === 'legacy' ? (legacyProvince?.districts ?? []) : [];
  const wards =
    filter.mode === 'legacy'
      ? (districts.find((district) => district.code === filter.district)?.wards ?? [])
      : (currentProvinces.get(filter.province)?.wards ?? []);
  return {
    provinces: provinceChoices[filter.mode],
    districts: sortByName(districts),
    localities: sortByName(wards),
  };
}

type Tier = 'province' | 'district' | 'ward';
const prefix = /^(thanh pho|tp\.?|tinh|quan|huyen|thi xa|tx\.?|phuong|xa|thi tran|dac khu)\s*/;
const permittedPrefixes: Record<Tier, RegExp> = {
  province: /^(thanh pho|tp\.?|tinh)$/,
  district: /^(thanh pho|tp\.?|quan|huyen|thi xa|tx\.?)$/,
  ward: /^(phuong|xa|thi tran|dac khu)$/,
};

function nameKey(value: string) {
  return normalizeAddress(value)
    .replace(/[–—]/g, '-')
    .replace(/\s*-\s*/g, '-');
}
function uniqueMatch<T extends AreaUnit>(options: T[], value: string, tier: Tier) {
  const label = nameKey(value);
  // Require a whitespace boundary, except in common abbreviated prefixes such as TP.HCM.
  const qualifier = label.match(
    /^(thanh pho|tinh|quan|huyen|thi xa|phuong|xa|thi tran|dac khu)(?=\s)|^(tp|tx)\.(?=\s|[a-z])|^(tp|tx)(?=\s)/,
  )?.[0];
  if (qualifier && !permittedPrefixes[tier].test(qualifier)) return undefined;
  if (!label) return undefined;

  const exact = options.filter((option) => nameKey(option.name) === label);
  if (exact.length) return exact.length === 1 ? exact[0] : undefined;

  const stem = qualifier ? label.slice(qualifier.length).trim() : label;
  const alias = tier === 'province' && ['hcm', 'tphcm'].includes(stem) ? 'ho chi minh' : stem;
  const matches = options.filter((option) => nameKey(option.name).replace(prefix, '') === alias);
  return matches.length === 1 ? matches[0] : undefined;
}

function matchPart<T extends AreaUnit>(options: T[], parts: string[], tier: Tier) {
  for (let index = parts.length - 1; index >= 0; index--) {
    const unit = uniqueMatch(options, parts[index]!, tier);
    if (unit) return { unit, index };
  }
}

function readLegacy(parts: string[]): SupplierArea | undefined {
  const province = uniqueMatch(legacyData, parts.at(-1) ?? '', 'province');
  const district = province
    ? matchPart<LegacyDistrict>(province.districts, parts.slice(0, -1), 'district')
    : matchPart(legacyDistricts, parts.slice(-1), 'district');
  if (!district) return province ? { province: province.code } : undefined;
  const districtArea = districtIndex.get(district.unit.code)!;
  const ward = province ? matchPart(districtArea.wards, parts.slice(0, district.index), 'ward') : undefined;
  return { province: districtArea.province, district: districtArea.code, locality: ward?.unit.code };
}

function readCurrent(parts: string[]): SupplierArea | undefined {
  const province = uniqueMatch(currentData, parts.at(-1) ?? '', 'province');
  if (!province) return;
  const ward = matchPart(province.wards, parts.slice(0, -1), 'ward');
  return { province: province.code, locality: ward?.unit.code };
}

function commonArea(areas: SupplierArea[] = []): SupplierArea | undefined {
  const first = areas[0];
  if (!first || areas.some((area) => area.province !== first.province)) return;
  return {
    province: first.province,
    district: areas.every((area) => area.district === first.district) ? first.district : undefined,
    locality: areas.every((area) => area.locality === first.locality) ? first.locality : undefined,
  };
}

function projectCurrent(area: SupplierArea): SupplierArea | undefined {
  const targets = area.locality ? wardTargets[area.locality] : undefined;
  if (targets) {
    return commonArea(
      targets.flatMap((code) => {
        const ward = currentWardAreas.get(code);
        return ward ? [ward] : [];
      }),
    );
  }
  const province = provinceTargets[area.province];
  return province ? { province } : undefined;
}

export function hasSampleSupplierArea(supplier: SupplierChoice) {
  return (
    supplier.code === 'DEMO-CD-TRANGAN' && normalizeAddress(supplier.address ?? '') === 'ninh binh, viet nam'
  );
}

/**
 * Khu vực của NCC: ưu tiên tỉnh/thành đã khai trong DB (`administrativeAreaName`, migration 0018);
 * địa chỉ chữ chỉ dùng để chi tiết tới phường/xã khi cùng tỉnh, hoặc để đoán khi DB chưa khai.
 */
export function supplierAreas(supplier: SupplierChoice): Partial<Record<AddressMode, SupplierArea>> {
  const fromAddress = addressAreas(supplier);
  const declared = supplier.administrativeAreaName
    ? uniqueMatch(currentData, supplier.administrativeAreaName, 'province')
    : undefined;
  if (!declared || fromAddress.current?.province === declared.code) return fromAddress;
  return {
    current: { province: declared.code },
    legacy: commonArea(oldProvincesByCurrent.get(declared.code)),
  };
}

function addressAreas(supplier: SupplierChoice): Partial<Record<AddressMode, SupplierArea>> {
  const parts = (supplier.address ?? '')
    .split(/[,;\n]+/)
    .map(normalizeAddress)
    .filter(Boolean);
  const hasCountry = parts.at(-1) === 'viet nam';
  if (supplier.countryCode !== 'VN' && !(supplier.countryCode == null && hasCountry)) return {};
  if (hasCountry) parts.pop();

  const legacy = hasSampleSupplierArea(supplier) ? oldWardAreas.get('14533') : readLegacy(parts);
  const current = readCurrent(parts);
  if (legacy?.district) return { legacy, current: projectCurrent(legacy) };
  if (current?.locality) {
    return { current, legacy: commonArea(oldWardsByCurrent.get(current.locality)) };
  }
  if (legacy) return { legacy, current: projectCurrent(legacy) };
  return { current, legacy: current ? commonArea(oldProvincesByCurrent.get(current.province)) : undefined };
}

export function matchesSupplierArea(supplier: SupplierChoice, filter: AreaFilter) {
  const area = supplierAreas(supplier)[filter.mode];
  return (
    area?.province === filter.province &&
    (!filter.district || filter.district === area.district) &&
    (!filter.locality || filter.locality === area.locality)
  );
}
