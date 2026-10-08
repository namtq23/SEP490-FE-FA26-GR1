import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { adminService } from '@/features/admin/services/admin.service';
import { notificationService } from '@/features/notifications/services/notification.service';
import { quotationService } from '@/features/quotes/services/quotation.service';
import { computeQuotation } from '@/features/quotes/utils/pricing';
import { ruleService } from './rule.service';
import type { SharedRuleInput } from './rule.types';

const floor = (pct: number): SharedRuleInput => ({
  name: `Sàn lãi gộp ${pct}%`,
  kind: 'margin_floor',
  value: { mode: 'percent', amount: pct },
  serviceTypes: ['hotel', 'vehicle', 'restaurant', 'attraction', 'visa'],
  conditions: [],
  validFrom: '2026-10-01',
  validTo: '2027-12-31',
});

async function bg0142Warnings() {
  const quote = (await quotationService.list({})).find((r) => r.quote.code === 'BG-2026-0142')!.quote;
  const calc = computeQuotation(quote, await ruleService.getPricingContext(quote.departureDate));
  return calc.warnings.filter((w) => w.code === 'margin_below_floor').map((w) => w.message);
}

describe('Quy tắc dùng chung: Nháp → Chờ duyệt → Đã duyệt | Từ chối', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-minh');
  });

  it('sàn lãi gộp đã duyệt chi phối cảnh báo báo giá (duyệt gần nhất thắng)', async () => {
    expect(await bg0142Warnings()).toEqual(['Lãi gộp 11,9% — dưới sàn 12%']);
    const draft = await ruleService.saveSharedDraft(floor(13));
    expect(draft).toMatchObject({ status: 'draft', code: expect.stringMatching(/^DC-\d{3}$/) });
    // Chưa duyệt → chưa áp.
    await ruleService.proposeShared(draft.id);
    expect(await bg0142Warnings()).toEqual(['Lãi gộp 11,9% — dưới sàn 12%']);

    setSessionUserId('u-tuan');
    const approved = await ruleService.approveShared(draft.id, {
      validFrom: '2026-11-01',
      validTo: '2027-06-30',
      note: 'Q4',
    });
    expect(approved).toMatchObject({
      status: 'approved',
      decidedBy: 'u-tuan',
      validFrom: '2026-11-01',
      approvalNote: 'Q4',
    });
    expect(await bg0142Warnings()).toEqual(['Lãi gộp 11,9% — dưới sàn 13%']);

    setSessionUserId('u-minh');
    const notes = await notificationService.list();
    expect(notes.some((n) => n.kind === 'shared_rule_approved')).toBe(true);
  });

  it('phụ thu dùng chung đã duyệt sinh dòng điều chỉnh như quy tắc chung', async () => {
    setSessionUserId('u-tuan');
    const ctxBefore = await ruleService.getPricingContext('2027-02-06');
    expect(ctxBefore.rules.some((r) => r.id === 'shr-tet-surcharge')).toBe(false);
    await ruleService.approveShared('shr-tet-surcharge', { validFrom: '2026-12-20', validTo: '2027-02-15' });
    const ctx = await ruleService.getPricingContext('2027-02-06');
    expect(ctx.rules.find((r) => r.id === 'shr-tet-surcharge')).toMatchObject({
      source: 'shared',
      enabled: true,
    });
  });

  it('từ chối bắt buộc ghi chú, lưu nhóm lý do; bị từ chối → nhân bản thành nháp mới', async () => {
    setSessionUserId('u-tuan');
    await expect(
      ruleService.rejectShared('shr-tet-surcharge', { category: 'overlap', note: '  ' }),
    ).rejects.toThrow('Nhập lý do từ chối');
    const rejected = await ruleService.rejectShared('shr-tet-surcharge', {
      category: 'overlap',
      note: 'Trùng phụ thu mặc định +20% của mùa Cao điểm Noel–Tết 2027',
    });
    expect(rejected).toMatchObject({ status: 'rejected', rejectCategory: 'overlap' });
    // Đã quyết định → không duyệt lại được.
    await expect(
      ruleService.approveShared(rejected.id, { validFrom: '2026-12-20', validTo: '2027-02-15' }),
    ).rejects.toThrow('Trạng thái quy tắc đã thay đổi');

    setSessionUserId('u-minh');
    const copy = await ruleService.duplicateShared(rejected.id);
    expect(copy).toMatchObject({
      status: 'draft',
      clonedFromId: rejected.id,
      rejectReason: undefined,
      name: rejected.name,
    });

    setSessionUserId('u-quan');
    const log = await adminService.listAuditLogs({ area: 'shared_rules' });
    expect(log[0]).toMatchObject({ action: 'nhân bản thành nháp mới' });
    expect(log[1].changes).toContainEqual({
      field: 'Lý do',
      after:
        'Trùng quy tắc hoặc phụ thu mặc định của mùa — Trùng phụ thu mặc định +20% của mùa Cao điểm Noel–Tết 2027',
    });
  });

  it('nháp mới sửa được; Chờ duyệt thì khoá sửa', async () => {
    const draft = await ruleService.saveSharedDraft(floor(14));
    await ruleService.saveSharedDraft({ ...floor(14), name: 'Sàn 14% sửa' }, draft.id);
    await ruleService.proposeShared(draft.id);
    await expect(ruleService.saveSharedDraft(floor(15), draft.id)).rejects.toThrow(
      'Trạng thái quy tắc đã thay đổi',
    );
  });
});
