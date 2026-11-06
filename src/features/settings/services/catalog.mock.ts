import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { diffFields, initialFields } from '@/features/admin/utils/audit-diff';
import { SEASON_FIELDS, STAR_TIER_FIELDS } from '../utils/catalog-audit';
import { validateSeason } from '../utils/season-utils';
import type { CatalogService } from './catalog.service';
import { contractKindMock } from './catalog-contract-kinds.mock';
import { segmentMock } from './catalog-segments.mock';
import { actorOf, blockDelete, catalogUsage } from './catalog-mock-utils';

/** Danh mục nền (CAP-17): mùa, hạng sao ở đây; phân khúc và loại HĐ ở file mock riêng. */
export { catalogUsage };

export const catalogMock: CatalogService = {
  listRegions: () => respond(() => mockStore.read((db) => db.regions)),
  listVehicleRegions: () => respond(() => mockStore.read((db) => db.vehicleRegions)),
  listSeasons: () =>
    respond(() =>
      mockStore.read((db) => [...db.seasons].sort((a, b) => a.startDate.localeCompare(b.startDate))),
    ),
  createSeason: (input) =>
    respond(() =>
      mockStore.write(['seasons', 'auditLogs'], (db) => {
        const error = validateSeason({ ...input, id: undefined }, db.seasons);
        if (error) throw new MockError(error);
        const season = { ...input, id: newId('ss') };
        db.seasons.push(season);
        const changes = initialFields(season, SEASON_FIELDS);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'thêm mùa',
          target: season.name,
          changes,
        });
        return season;
      }),
    ),
  updateSeason: (id, input) =>
    respond(() =>
      mockStore.write(['seasons', 'auditLogs'], (db) => {
        const error = validateSeason({ ...input, id }, db.seasons);
        if (error) throw new MockError(error);
        const season = byId(db.seasons, id, 'mùa');
        const before = structuredClone(season);
        Object.assign(season, input);
        const changes = diffFields(before, season, SEASON_FIELDS);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'sửa mùa',
          target: season.name,
          changes,
        });
        return season;
      }),
    ),
  setSeasonDisabled: (id, disabled) =>
    respond(() =>
      mockStore.write(['seasons', 'auditLogs'], (db) => {
        const season = byId(db.seasons, id, 'mùa');
        season.disabled = disabled || undefined;
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: disabled ? 'tắt mùa' : 'bật lại mùa',
          target: season.name,
          changes: [
            {
              field: 'Trạng thái',
              before: disabled ? 'Đang dùng' : 'Đã tắt',
              after: disabled ? 'Đã tắt' : 'Đang dùng',
            },
          ],
        });
        return season;
      }),
    ),
  deleteSeason: (id) =>
    respond(() =>
      mockStore.write(['seasons', 'auditLogs'], (db) => {
        blockDelete(catalogUsage(db).seasons[id] ?? 0, 'mùa', 'bảng giá');
        const season = byId(db.seasons, id, 'mùa');
        db.seasons = db.seasons.filter((s) => s.id !== id);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'xoá mùa',
          target: season.name,
          before: season.name,
        });
      }),
    ),
  ...segmentMock,
  ...contractKindMock,
  listStarTiers: () =>
    respond(() => mockStore.read((db) => [...db.starTiers].sort((a, b) => a.sortOrder - b.sortOrder))),
  createStarTier: (input) =>
    respond(() =>
      mockStore.write(['starTiers', 'auditLogs'], (db) => {
        if (db.starTiers.some((s) => s.code === input.code))
          throw new MockError(`Mã hạng ${input.code} đã tồn tại`);
        const sortOrder = Math.max(0, ...db.starTiers.map((s) => s.sortOrder)) + 1;
        const tier = { ...input, sortOrder, id: newId('st') };
        db.starTiers.push(tier);
        const changes = initialFields(tier, STAR_TIER_FIELDS);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'thêm hạng sao',
          target: tier.name,
          changes,
        });
        return tier;
      }),
    ),
  updateStarTier: (id, input) =>
    respond(() =>
      mockStore.write(['starTiers', 'auditLogs'], (db) => {
        if (db.starTiers.some((s) => s.id !== id && s.code === input.code))
          throw new MockError(`Mã hạng ${input.code} đã tồn tại`);
        const tier = byId(db.starTiers, id, 'hạng sao');
        const before = structuredClone(tier);
        Object.assign(tier, input, { sortOrder: before.sortOrder });
        const changes = diffFields(before, tier, STAR_TIER_FIELDS);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'sửa hạng sao',
          target: tier.name,
          changes,
        });
        return tier;
      }),
    ),
  deleteStarTier: (id) =>
    respond(() =>
      mockStore.write(['starTiers', 'auditLogs'], (db) => {
        blockDelete(catalogUsage(db).starTiers[id] ?? 0, 'hạng sao', 'khách sạn');
        const tier = byId(db.starTiers, id, 'hạng sao');
        db.starTiers = db.starTiers.filter((s) => s.id !== id);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'xoá hạng sao',
          target: tier.name,
          before: tier.code,
        });
      }),
    ),
  getUsage: () => respond(() => mockStore.read(catalogUsage)),
};
