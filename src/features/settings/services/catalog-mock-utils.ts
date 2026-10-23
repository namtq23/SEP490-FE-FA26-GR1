import { MockError, requireActor } from '@/mocks/mock-utils';
import type { MockDb } from '@/mocks/db.types';
import type { CatalogUsage } from './catalog.service';

/**
 * Mức dùng của danh mục: số bảng giá theo mùa; bảng giá + báo giá theo phân khúc; khách sạn theo
 * hạng sao; HĐ + phụ lục theo loại HĐ.
 */
export function catalogUsage(db: Readonly<MockDb>): CatalogUsage {
  const seasons: Record<string, number> = {};
  db.priceSheets.forEach((s) => (seasons[s.seasonId] = (seasons[s.seasonId] ?? 0) + 1));
  const sheetsBySegment = new Map<string, Set<string>>();
  db.priceCells.forEach((c) =>
    sheetsBySegment.set(c.segmentId, (sheetsBySegment.get(c.segmentId) ?? new Set()).add(c.sheetId)),
  );
  const segments: CatalogUsage['segments'] = {};
  db.segments.forEach((s) => {
    segments[s.id] = {
      sheets: sheetsBySegment.get(s.id)?.size ?? 0,
      quotes: db.quotations.filter((q) => q.segmentId === s.id && !q.supersededById).length,
    };
  });
  const starTiers: Record<string, number> = {};
  db.suppliers.forEach((s) => {
    if (s.hotel) starTiers[s.hotel.starTierId] = (starTiers[s.hotel.starTierId] ?? 0) + 1;
  });
  // Loại HĐ: đếm theo id của dòng danh mục, gộp cả HĐ và phụ lục offer đang dùng mã đó.
  const contractKinds: Record<string, number> = {};
  const idOfCode = new Map(db.contractKinds.map((k) => [k.code, k.id]));
  const bump = (code: string) => {
    const id = idOfCode.get(code);
    if (id) contractKinds[id] = (contractKinds[id] ?? 0) + 1;
  };
  db.contracts.forEach((c) => bump(c.kind));
  db.contractAddenda.forEach((a) => bump(a.kind));
  return { seasons, segments, starTiers, contractKinds };
}

export function blockDelete(n: number, what: string, unit: string): void {
  if (n > 0) throw new MockError(`Không xoá được: ${what} đang dùng ở ${n} ${unit}`, 'in_use');
}

export const actorOf = (db: MockDb) => requireActor(db).id;
