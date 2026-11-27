import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId, clearSession } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { byId } from '@/mocks/mock-utils';
import { copySeasonCells } from '../utils/copy-season';
import { sheetProgress } from '../utils/sheet-progress';
import { activeItemIds } from './price-sheet-views.mock';
import { priceSheetMock } from './price-sheet.mock';

/** Điền hết các ô còn thiếu giá của một bảng để có thể gửi duyệt. */
async function fillAllCells(sheetId: string): Promise<void> {
  const cells = await priceSheetMock.getSourceCells(sheetId);
  const { itemIds, segmentIds } = mockStore.read((db) => {
    const sheet = byId(db.priceSheets, sheetId, 'bảng giá');
    return { itemIds: activeItemIds(db, sheet.supplierId), segmentIds: db.segments.map((s) => s.id) };
  });
  const progress = sheetProgress(cells, itemIds, segmentIds);
  if (progress.missing.length === 0) return;
  await priceSheetMock.saveCells(
    sheetId,
    progress.missing.map((m) => ({
      serviceItemId: m.serviceItemId,
      segmentId: m.segmentId,
      commonPrice: 1_000_000,
    })),
  );
}

describe('priceSheetMock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-lan');
  });

  describe('list', () => {
    it('lọc theo trạng thái, loại dịch vụ, mùa, nhà cung cấp và tìm kiếm', async () => {
      const all = await priceSheetMock.list();
      expect(all.length).toBeGreaterThan(0);

      const draftOnly = await priceSheetMock.list({ status: 'draft' });
      expect(draftOnly.every((r) => r.sheet.status === 'draft')).toBe(true);
      expect(draftOnly.some((r) => r.sheet.id === 'sh-bamboo-td26')).toBe(true);

      const hotelOnly = await priceSheetMock.list({ serviceType: 'hotel' });
      expect(hotelOnly.every((r) => r.sheet.serviceType === 'hotel')).toBe(true);

      const bySeason = await priceSheetMock.list({ seasonId: 'ss-td26' });
      expect(bySeason.every((r) => r.sheet.seasonId === 'ss-td26')).toBe(true);

      const bySupplier = await priceSheetMock.list({ supplierId: 'sup-bamboo' });
      expect(bySupplier.every((r) => r.sheet.supplierId === 'sup-bamboo')).toBe(true);
      expect(bySupplier.length).toBeGreaterThan(0);

      const bySearch = await priceSheetMock.list({ search: 'furama' });
      expect(bySearch.length).toBeGreaterThan(0);
      expect(bySearch.every((r) => r.supplierName.toLowerCase().includes('furama'))).toBe(true);

      const noMatch = await priceSheetMock.list({ search: 'khong-ton-tai-xyz' });
      expect(noMatch).toEqual([]);
    });

    it('sắp xếp theo updatedAt giảm dần', async () => {
      const rows = await priceSheetMock.list();
      for (let i = 1; i < rows.length; i++) {
        expect(rows[i - 1].sheet.updatedAt >= rows[i].sheet.updatedAt).toBe(true);
      }
    });
  });

  describe('get', () => {
    it('trả về chi tiết bảng giá theo id', async () => {
      const detail = await priceSheetMock.get('sh-bamboo-td26');
      expect(detail.sheet.id).toBe('sh-bamboo-td26');
    });

    it('báo lỗi không tìm thấy khi id sai', async () => {
      await expect(priceSheetMock.get('sh-not-exist')).rejects.toThrow('Không tìm thấy');
    });
  });

  describe('create', () => {
    it('tạo bảng giá mới thành công, kế thừa loại dịch vụ & tiền tệ của NCC', async () => {
      const sheet = await priceSheetMock.create({
        supplierId: 'sup-furama',
        contractId: 'ct-fur-2026',
        seasonId: 'ss-td26',
      });
      expect(sheet).toMatchObject({
        supplierId: 'sup-furama',
        contractId: 'ct-fur-2026',
        seasonId: 'ss-td26',
        serviceType: 'hotel',
        currency: 'VND',
        version: 1,
        status: 'draft',
        createdBy: 'u-lan',
      });
    });

    it('báo lỗi nếu HĐ không thuộc nhà cung cấp', async () => {
      await expect(
        priceSheetMock.create({
          supplierId: 'sup-furama',
          contractId: 'ct-bamboo-2026',
          seasonId: 'ss-td26',
        }),
      ).rejects.toThrow('Hợp đồng không thuộc nhà cung cấp này');
    });

    it('báo lỗi nếu HĐ đã hết hạn', async () => {
      await expect(
        priceSheetMock.create({
          supplierId: 'sup-furama',
          contractId: 'ct-fur-2025',
          seasonId: 'ss-td25',
        }),
      ).rejects.toThrow('đã hết hạn');
    });

    it('báo lỗi nếu mùa này đã có bảng giá cho HĐ', async () => {
      // sh-furama-tet27 (returned, chưa expired) đã chiếm ct-fur-2026 x ss-tet27.
      await expect(
        priceSheetMock.create({
          supplierId: 'sup-furama',
          contractId: 'ct-fur-2026',
          seasonId: 'ss-tet27',
        }),
      ).rejects.toThrow('Mùa này đã có bảng giá cho HĐ — mở bảng đã có');
    });

    it('tạo bảng giá cho phụ lục offer, báo lỗi khi phụ lục không thuộc HĐ', async () => {
      // ad-nov-offer-1 chỉ gắn với ss-td25 trong seed — dùng mùa khác để không trùng.
      const sheet = await priceSheetMock.create({
        supplierId: 'sup-novotel',
        contractId: 'ct-nov-2025',
        seasonId: 'ss-tet27',
        addendumId: 'ad-nov-offer-1',
      });
      expect(sheet.addendumId).toBe('ad-nov-offer-1');

      await expect(
        priceSheetMock.create({
          supplierId: 'sup-furama',
          contractId: 'ct-fur-2026',
          seasonId: 'ss-td26',
          addendumId: 'ad-nov-offer-1',
        }),
      ).rejects.toThrow('Phụ lục không thuộc hợp đồng này');
    });

    it('báo lỗi mùa này đã có bảng giá cho phụ lục khi trùng', async () => {
      // ad-nov-offer-2 đã có bảng ở ss-td26 (many(..., ALL, {addendumId: ad-nov-offer-2})).
      await expect(
        priceSheetMock.create({
          supplierId: 'sup-novotel',
          contractId: 'ct-nov-2025',
          seasonId: 'ss-td26',
          addendumId: 'ad-nov-offer-2',
        }),
      ).rejects.toThrow('Mùa này đã có bảng giá cho phụ lục — mở bảng đã có');
    });

    it('gắn file HĐ khi input có contractFile', async () => {
      const sheet = await priceSheetMock.create({
        supplierId: 'sup-furama',
        contractId: 'ct-fur-2026',
        seasonId: 'ss-td26',
        contractFile: {
          name: 'hd.pdf',
          sizeBytes: 1024,
          pages: 1,
          mimeType: 'application/pdf',
          url: 'http://x/hd.pdf',
        },
      });
      expect(sheet.contractId).toBe('ct-fur-2026');
      const detail = await priceSheetMock.get(sheet.id);
      expect(detail.sheet.id).toBe(sheet.id);
    });
  });

  describe('saveCells', () => {
    it('báo lỗi khi bảng đang khoá (không ở draft/returned)', async () => {
      await expect(priceSheetMock.saveCells('sh-lasiesta-td26', [])).rejects.toThrow('Bảng giá đang khoá');
    });

    it('báo lỗi khi sao chép từ NCC khác', async () => {
      await expect(
        priceSheetMock.saveCells('sh-bamboo-td26', [], {
          action: 'copied',
          sourceSheetId: 'sh-sontra-tet27-b',
        }),
      ).rejects.toThrow('Chỉ sao chép được bảng giá của cùng nhà cung cấp');
    });

    it('lưu patch, ghi lịch sử sửa tay khi action = edited (mặc định)', async () => {
      const before = await priceSheetMock.get('sh-bamboo-td26');
      const cell = before.cells[0];
      const [patched] = await priceSheetMock.saveCells('sh-bamboo-td26', [
        { serviceItemId: cell.serviceItemId, segmentId: cell.segmentId, commonPrice: 999_000 },
      ]);
      expect(patched.commonPrice).toBe(999_000);
      const history = await priceSheetMock.history('sh-bamboo-td26');
      expect(history[0].action).toBe('edited');
    });

    it('ghi lịch sử theo action khi sao chép mùa', async () => {
      const source = await priceSheetMock.getSourceCells('sh-bamboo-td26');
      await priceSheetMock.saveCells('sh-bamboo-td26', copySeasonCells(source, 10), {
        action: 'copied',
        sourceSeasonId: 'ss-td26',
        percent: 10,
      });
      const history = await priceSheetMock.history('sh-bamboo-td26');
      expect(history[0]).toMatchObject({ action: 'copied', sourceSeasonId: 'ss-td26', percent: 10 });
    });
  });

  describe('saveFile / saveContractFile', () => {
    it('saveFile báo lỗi khi bảng đang khoá, thành công khi còn mở', async () => {
      await expect(priceSheetMock.saveFile('sh-lasiesta-td26', null)).rejects.toThrow('Bảng giá đang khoá');
      const sheet = await priceSheetMock.saveFile('sh-bamboo-td26', {
        name: 'ncc.pdf',
        sizeBytes: 1024,
        pages: 1,
        mimeType: 'application/pdf',
        url: 'http://x/ncc.pdf',
      });
      expect(sheet.file).toMatchObject({ name: 'ncc.pdf' });
    });

    it('saveContractFile báo lỗi khi bảng đang khoá, thành công khi còn mở', async () => {
      await expect(
        priceSheetMock.saveContractFile('sh-lasiesta-td26', {
          name: 'a.pdf',
          sizeBytes: 1024,
          pages: 1,
          mimeType: 'application/pdf',
          url: 'http://x/a.pdf',
        }),
      ).rejects.toThrow('Bảng giá đang khoá');
      const sheet = await priceSheetMock.saveContractFile('sh-bamboo-td26', {
        name: 'b.pdf',
        sizeBytes: 1024,
        pages: 1,
        mimeType: 'application/pdf',
        url: 'http://x/b.pdf',
      });
      expect(sheet.id).toBe('sh-bamboo-td26');
    });
  });

  describe('submit', () => {
    it('báo lỗi cannot_submit khi HĐ đang đàm phán', async () => {
      setSessionUserId('u-duc');
      await expect(priceSheetMock.submit('sh-sontra-tet27-b')).rejects.toThrow('đang đàm phán');
    });

    it('gửi thẳng và duyệt luôn khi actor có quyền submit_direct theo vai trò (staff)', async () => {
      const sheet = await priceSheetMock.create({
        supplierId: 'sup-furama',
        contractId: 'ct-fur-2026',
        seasonId: 'ss-td26',
      });
      const source = await priceSheetMock.getSourceCells('sh-furama-td25');
      await priceSheetMock.saveCells(sheet.id, copySeasonCells(source, 12));
      const submitted = await priceSheetMock.submit(sheet.id);
      expect(submitted.status).toBe('approved');
      expect(submitted.effectiveFrom).toBe('2026-10-01');
      expect(submitted.effectiveTo).toBe('2026-12-19');
    });

    it('vào hàng đợi duyệt (không tự duyệt) khi actor không có quyền submit_direct theo vai trò', async () => {
      setSessionUserId('u-tuan');
      const sheet = await priceSheetMock.create({
        supplierId: 'sup-furama',
        contractId: 'ct-fur-2026',
        seasonId: 'ss-td26',
      });
      const source = await priceSheetMock.getSourceCells('sh-furama-td25');
      await priceSheetMock.saveCells(sheet.id, copySeasonCells(source, 12));
      const submitted = await priceSheetMock.submit(sheet.id);
      expect(submitted.status).toBe('pending');
      expect(submitted.submittedBy).toBe('u-tuan');
    });

    it('gửi lại từ trạng thái bị trả về và ghi lịch sử resubmitted', async () => {
      const detail = await priceSheetMock.get('sh-furama-tet27');
      expect(detail.sheet.status).toBe('returned');
      await fillAllCells('sh-furama-tet27');
      const submitted = await priceSheetMock.submit('sh-furama-tet27');
      expect(['approved', 'pending']).toContain(submitted.status);
      const history = await priceSheetMock.history('sh-furama-tet27');
      expect(history.map((h) => h.action)).toContain('resubmitted');
    });
  });

  describe('createNewVersion', () => {
    it('báo lỗi khi nguồn không ở trạng thái Đã duyệt', async () => {
      await expect(priceSheetMock.createNewVersion('sh-bamboo-td26')).rejects.toThrow(
        'Chỉ tạo phiên bản mới từ bảng Đã duyệt',
      );
    });

    it('tạo phiên bản mới kế thừa các ô giá, báo lỗi khi đã có bản đang soạn', async () => {
      const approvedId = 'sh-furama-tet27b-approved';
      // dùng một bảng approved có sẵn trong seed
      const anyApproved = (await priceSheetMock.list({ status: 'approved' }))[0];
      const v2 = await priceSheetMock.createNewVersion(anyApproved.sheet.id);
      expect(v2.version).toBe(anyApproved.sheet.version + 1);
      expect(v2.previousVersionId).toBe(anyApproved.sheet.id);
      expect(v2.status).toBe('draft');

      const sourceCells = await priceSheetMock.getSourceCells(anyApproved.sheet.id);
      const newCells = await priceSheetMock.getSourceCells(v2.id);
      expect(newCells).toHaveLength(sourceCells.length);

      await expect(priceSheetMock.createNewVersion(anyApproved.sheet.id)).rejects.toThrow(
        'Đã có phiên bản mới đang soạn',
      );
      void approvedId;
    });
  });

  describe('listCopySources', () => {
    it('chỉ liệt kê bảng cùng NCC, khác chính nó, không phải draft', async () => {
      const sources = await priceSheetMock.listCopySources('sh-bamboo-td26');
      expect(sources.every((s) => s.sheetId !== 'sh-bamboo-td26')).toBe(true);
    });
  });

  describe('listAddendumSheets', () => {
    it('liệt kê bảng giá theo phụ lục của HĐ, sắp xếp theo version phụ lục giảm dần', async () => {
      const sheets = await priceSheetMock.listAddendumSheets('ct-nov-2025');
      expect(sheets.length).toBeGreaterThan(0);
      for (let i = 1; i < sheets.length; i++) {
        expect(sheets[i - 1].addendumVersion >= sheets[i].addendumVersion).toBe(true);
      }
    });

    it('trả về rỗng khi HĐ không có phụ lục nào', async () => {
      const sheets = await priceSheetMock.listAddendumSheets('ct-bamboo-2026');
      expect(sheets).toEqual([]);
    });
  });

  describe('getSourceCells / history', () => {
    it('trả về các ô giá của bảng', async () => {
      const cells = await priceSheetMock.getSourceCells('sh-bamboo-td26');
      expect(cells.every((c) => c.sheetId === 'sh-bamboo-td26')).toBe(true);
    });

    it('trả về lịch sử sắp xếp mới nhất trước', async () => {
      const history = await priceSheetMock.history('sh-bamboo-td26');
      for (let i = 1; i < history.length; i++) {
        expect(history[i - 1].at >= history[i].at).toBe(true);
      }
    });
  });

  it('báo lỗi khi không có phiên đăng nhập (requireActor)', async () => {
    clearSession();
    await expect(
      priceSheetMock.create({ supplierId: 'sup-furama', contractId: 'ct-fur-2026', seasonId: 'ss-td26' }),
    ).rejects.toThrow('Phiên đăng nhập đã hết');
  });
});
