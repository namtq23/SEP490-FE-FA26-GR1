import type { VehicleRegion } from '@/features/settings/services/catalog.types';

export interface AreaOption {
  id: string;
  countryId: string;
  name: string;
}

function normalizeVn(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/\./g, ' ')
    .replace(/\b(tp|thanh pho|tinh)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

const NORTH_PROVINCES = new Set([
  'ha noi',
  'hai phong',
  'quang ninh',
  'bac ninh',
  'hung yen',
  'ninh binh',
  'lao cai',
  'lai chau',
  'dien bien',
  'son la',
  'tuyen quang',
  'cao bang',
  'lang son',
  'thai nguyen',
  'phu tho',
]);

const CENTRAL_PROVINCES = new Set([
  'thanh hoa',
  'nghe an',
  'ha tinh',
  'quang tri',
  'hue',
  'da nang',
  'quang ngai',
  'gia lai',
  'khanh hoa',
  'dak lak',
  'lam dong',
]);

const SOUTH_PROVINCES = new Set([
  'ho chi minh',
  'dong nai',
  'tay ninh',
  'dong thap',
  'vinh long',
  'can tho',
  'ca mau',
  'an giang',
]);

/** Tìm Tỉnh/thành khớp từ chuỗi địa chỉ (duyệt từ cuối địa chỉ lên, khớp nguyên từ, ưu tiên tên dài hơn). */
export function matchAreaFromAddress<T extends AreaOption>(
  addressText: string,
  areas: T[],
  countryId?: string,
): T | undefined {
  if (!addressText.trim()) return undefined;
  const scoped = countryId ? areas.filter((a) => a.countryId === countryId) : areas;
  const sorted = [...scoped].sort((a, b) => b.name.length - a.name.length);
  const segments = addressText
    .split(',')
    .map((s) => normalizeVn(s))
    .filter(Boolean)
    .reverse();

  for (const seg of segments) {
    const hit = sorted.find((area) => {
      const needle = normalizeVn(area.name);
      if (needle.length < 2) return false;
      const re = new RegExp(`(?:^|\\s)${needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?:\\s|$)`);
      return re.test(seg);
    });
    if (hit) return hit;
  }
  return undefined;
}

/** Suy ra Vùng miền (Bắc / Trung / Nam) từ tên Tỉnh/thành. */
export function inferVehicleRegionFromArea(
  areaName: string,
  vehicleRegions: VehicleRegion[],
): VehicleRegion | undefined {
  const norm = normalizeVn(areaName);
  let target: 'bac' | 'trung' | 'nam' | null = null;
  if (NORTH_PROVINCES.has(norm)) target = 'bac';
  else if (CENTRAL_PROVINCES.has(norm)) target = 'trung';
  else if (SOUTH_PROVINCES.has(norm)) target = 'nam';
  if (!target) return undefined;
  return vehicleRegions.find((r) => normalizeVn(r.name).includes(target));
}
