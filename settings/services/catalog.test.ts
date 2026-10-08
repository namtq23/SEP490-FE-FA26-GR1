import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { adminService } from '@/features/admin/services/admin.service';
import { seasonFormValues, seasonSchema } from '../components/seasons/season-form';
import { segmentFormValues, segmentSchema } from '../components/segments/segment-form';
import { starTierFormValues, starTierSchema } from '../components/star-tiers/star-tier-form';
import { seasonStatus } from '../utils/season-utils';
import { normalizeCountries, validateSegment } from '../utils/segment-utils';
import { catalogService } from './catalog.service';

const le304 = {
  code: 'LE304',
  name: 'Lễ 30/4 2027',
  type: 'holiday' as const,
  startDate: '2027-04-28',
  endDate: '2027-05-03',
  priority: 5,
  defaultSurchargePct: 20,
};

describe('Cấu hình — danh mục nền qua kho mock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-minh');
  });

  it('Flow 9: thêm mùa Lễ 30/4 (ưu tiên cao hơn) → có trong danh sách; nhật ký ghi giá trị ban đầu', async () => {
    const season = await catalogService.createSeason(le304);
    expect((await catalogService.listSeasons()).map((s) => s.id)).toContain(season.id);
    await expect(catalogService.createSeason({ ...le304, code: 'X', priority: 2 })).rejects.toThrow(
      'Trùng Xuân 2027 — đặt ưu tiên khác',
    );
    setSessionUserId('u-quan');
    const [log] = await adminService.listAuditLogs({ area: 'catalog' });
    expect(log).toMatchObject({ action: 'thêm mùa', target: 'Lễ 30/4 2027' });
    expect(log.changes).toContainEqual({ field: 'Phụ thu mặc định', after: '+20%' });
  });

  it('mùa/phân khúc đang dùng: không xoá được, tắt thay vì xoá', async () => {
    const usage = await catalogService.getUsage();
    expect(usage.seasons['ss-td26']).toBeGreaterThan(0);
    expect(usage.segments['seg-east-asia'].sheets).toBeGreaterThan(0);
    await expect(catalogService.deleteSeason('ss-td26')).rejects.toThrow('Không xoá được: mùa đang dùng ở');
    await expect(catalogService.deleteSegment('seg-east-asia')).rejects.toThrow(
      'Không xoá được: phân khúc đang dùng ở',
    );

    const off = await catalogService.setSeasonDisabled('ss-td26', true);
    expect(off.disabled).toBe(true);
    expect(seasonStatus(off, '2026-10-06')).toBe('disabled');
    expect((await catalogService.setSeasonDisabled('ss-td26', false)).disabled).toBeUndefined();

    const fresh = await catalogService.createSeason(le304);
    await catalogService.deleteSeason(fresh.id);
    expect((await catalogService.listSeasons()).some((s) => s.id === fresh.id)).toBe(false);
  });

  it('sửa phân khúc ghi thay đổi theo trường; mã trùng bị chặn', async () => {
    const seg = (await catalogService.listSegments())[0];
    await catalogService.updateSegment(seg.id, { ...seg, markupMinPct: 13 });
    setSessionUserId('u-quan');
    const [log] = await adminService.listAuditLogs({ area: 'catalog' });
    expect(log.changes).toEqual([{ field: 'Markup gợi ý', before: '12–18%', after: '13–18%' }]);
    setSessionUserId('u-minh');
    await expect(catalogService.createSegment({ ...seg, name: 'Trùng' })).rejects.toThrow(
      'Mã phân khúc EAST_ASIA đã tồn tại',
    );
  });

  it('hạng sao đang có khách sạn không xoá được', async () => {
    await expect(catalogService.deleteStarTier('st-4')).rejects.toThrow('đang dùng ở');
  });
});

describe('Form danh mục (zod)', () => {
  it('mùa: đến < từ, trùng ưu tiên, mã', async () => {
    mockStore.reset();
    const seasons = await catalogService.listSeasons();
    const schema = seasonSchema(seasons);
    const v = {
      ...seasonFormValues(),
      name: 'Lễ',
      code: 'le304',
      type: 'holiday' as const,
      priority: '2',
      defaultSurchargePct: '20',
    };
    const msgs = (x: typeof v) => {
      const r = schema.safeParse(x);
      return r.success ? [] : r.error.issues.map((i) => i.message);
    };
    expect(msgs({ ...v, startDate: '2027-05-03', endDate: '2027-04-28' })).toContain(
      'Ngày kết thúc phải sau ngày bắt đầu',
    );
    expect(msgs({ ...v, startDate: '2027-04-28', endDate: '2027-05-03' })).toContain(
      'Trùng Xuân 2027 — đặt ưu tiên khác',
    );
    expect(msgs({ ...v, startDate: '2027-04-28', endDate: '2027-05-03', priority: '5' })).toEqual([]);
    expect(
      msgs({
        ...v,
        startDate: '2027-04-28',
        endDate: '2027-05-03',
        priority: '5',
        defaultSurchargePct: '150',
      }),
    ).toContain('Nhập % từ −50 đến 100');
  });

  it('phân khúc: mã nước, khoảng markup', () => {
    expect(normalizeCountries(['tw', 'TW', ' jp '])).toEqual(['TW', 'JP']);
    expect(validateSegment({ code: 'east asia', markupMinPct: 1, markupMaxPct: 2 }, [])).toMatch(
      'Mã gồm chữ hoa',
    );
    const r = segmentSchema([]).safeParse({
      ...segmentFormValues(),
      code: 'eu_us',
      name: 'Âu',
      countries: [],
      markupMinPct: '20',
      markupMaxPct: '15',
    });
    const messages = r.success ? [] : r.error.issues.map((i) => i.message);
    expect(messages).toEqual(['Thêm ít nhất một mã nước', 'Markup tối đa phải ≥ tối thiểu']);
  });

  it('hạng sao: 3★/4★ chỉ tiêu chuẩn; 5★ phải có hạng tương đương', () => {
    const schema = starTierSchema([]);
    const bad4 = schema.safeParse({
      ...starTierFormValues(),
      code: '4X',
      name: '4',
      stars: '4',
      equivalentTier: 'local',
    });
    const bad5 = schema.safeParse({
      ...starTierFormValues(),
      code: '5X',
      name: '5',
      stars: '5',
      equivalentTier: 'standard',
    });
    expect(bad4.success || bad4.error.issues[0].message).toBe('Hạng 3★/4★ chỉ có hạng tiêu chuẩn');
    expect(bad5.success || bad5.error.issues[0].message).toBe(
      'Hạng 5★ cần chọn quốc tế, local hoặc gần ngưỡng',
    );
  });
});
