import { beforeAll, describe, expect, it } from 'vitest';
import { today } from '@/lib/clock';
import { setSessionUserId } from '@/lib/session';
import { adminService } from '@/features/admin/services/admin.service';
import { approvalService } from '@/features/approvals/services/approval.service';
import { authService } from '@/features/auth/services/auth.service';
import { notificationService } from '@/features/notifications/services/notification.service';
import { priceSheetService } from '@/features/price-sheets/services/price-sheet.service';
import { copySeasonCells } from '@/features/price-sheets/utils/copy-season';
import { quotationService } from '@/features/quotes/services/quotation.service';
import { rateService } from '@/features/rates/services/rate.service';
import { reportService } from '@/features/reports/services/report.service';
import { mockStore } from './store';

/**
 * Luồng demo nối end-to-end qua service (SPEC › Success signal):
 * Lan nhập & gửi duyệt → Lê Minh duyệt → Kho giá có giá → Thu Hà báo giá → gửi → xác nhận → KPI đổi.
 */
describe('Kho mock dùng chung — luồng demo', () => {
  beforeAll(() => mockStore.reset());

  let sheetId = '';
  let quoteId = '';

  it('Lan tạo bảng giá Furama Thu–Đông 2026, sao chép Thu–Đông 2025 +12% và gửi duyệt', async () => {
    setSessionUserId('u-lan');
    const sheet = await priceSheetService.create({
      supplierId: 'sup-furama',
      contractId: 'ct-fur-2026',
      seasonId: 'ss-td26',
    });
    sheetId = sheet.id;
    const source = await priceSheetService.getSourceCells('sh-furama-td25');
    await priceSheetService.saveCells(sheetId, copySeasonCells(source, 12), {
      action: 'copied',
      sourceSeasonId: 'ss-td25',
      percent: 12,
    });
    const detail = await priceSheetService.get(sheetId);
    expect(detail.cells).toHaveLength(16);
    expect(detail.previous?.season.id).toBe('ss-td25');
    const submitted = await priceSheetService.submit(sheetId);
    expect(submitted.status).toBe('pending');
    await expect(priceSheetService.saveCells(sheetId, [])).rejects.toThrow('Bảng giá đang khoá');
  });

  it('Lê Minh thấy bảng trong hàng đợi + thông báo, duyệt → ô vào Kho giá', async () => {
    setSessionUserId('u-minh');
    const notes = await notificationService.list();
    expect(notes.some((n) => n.link === `/approvals/${sheetId}` && !n.read)).toBe(true);
    const queue = await approvalService.queue({ serviceTypes: ['hotel'] });
    expect(queue.map((r) => r.sheet.id)).toContain(sheetId);
    await approvalService.approve(sheetId, {
      effectiveFrom: '2026-10-01',
      effectiveTo: '2026-12-19',
      note: 'Khớp HĐ trang 3',
    });
    const rates = await rateService.search({
      serviceType: 'hotel',
      regionId: 'rg-dn',
      useDate: '2026-12-10',
      segmentId: 'seg-east-asia',
    });
    const furama = rates.find((r) => r.supplierId === 'sup-furama' && r.serviceCode === 'DLX');
    expect(furama).toMatchObject({ net: 3_640_000, validity: 'valid' });
  });

  it('Thu Hà tạo báo giá, thêm 2 khách sạn → 2 phương án, gửi rồi xác nhận', async () => {
    setSessionUserId('u-thuha');
    const quote = await quotationService.create({
      partnerName: 'Formosa Travel',
      partnerCountry: 'TW',
      tourName: 'Đà Nẵng 2N1Đ',
      segmentId: 'seg-east-asia',
      departureDate: '2026-12-10',
      days: 2,
      nights: 1,
      pax: 20,
      groupFoc: 1,
      exchangeRate: 26_000,
      noShopping: true,
      markupPct: 15,
    });
    quoteId = quote.id;
    const rates = await rateService.search({
      serviceType: 'hotel',
      regionId: 'rg-dn',
      useDate: '2026-12-10',
      segmentId: 'seg-east-asia',
    });
    const pick = (supplierId: string, code: string) =>
      rates.find((r) => r.supplierId === supplierId && r.serviceCode === code)!.cellId;
    const picks = [pick('sup-furama', 'DLX'), pick('sup-novotel', 'SUP')];
    const withHotels = await quotationService.addRateItems(quoteId, 1, picks);
    expect(withHotels.items.map((i) => i.option ?? 'A')).toEqual(['A', 'B']);
    expect(withHotels.items[0].snapshot.net).toBe(3_640_000);
    expect((await quotationService.markSent(quoteId)).status).toBe('sent');
    expect((await quotationService.confirm(quoteId)).status).toBe('confirmed');
  });

  it('Tổng quản thấy báo giá vừa xác nhận trong KPI kỳ này', async () => {
    setSessionUserId('u-tuan');
    const summary = await reportService.summary({ period: 'month', anchorDate: today() });
    expect(summary.current.confirmedCount).toBeGreaterThanOrEqual(1);
    expect(summary.current.revenueUsd).toBeGreaterThan(0);
  });

  it('Quân đổi quyền Quản lý · Danh mục nền E → R; phiên của Lê Minh nhận ma trận mới; ghi Nhật ký', async () => {
    setSessionUserId('u-quan');
    await adminService.savePermissionChanges([{ role: 'manager', area: 'catalog', level: 'R' }]);
    const log = await adminService.listAuditLogs({ area: 'permissions' });
    expect(log[0]).toMatchObject({
      action: 'đổi quyền Quản lý',
      target: 'Danh mục nền (mùa, phân khúc, hạng sao)',
      before: 'E',
      after: 'R',
    });
    await expect(adminService.setUserStatus('u-quan', 'locked')).rejects.toThrow(
      'Không khoá được quản trị viên cuối cùng',
    );
    setSessionUserId('u-minh');
    expect((await authService.getSession())?.permissionMatrix.manager.catalog).toBe('R');
  });
});
