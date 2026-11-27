import { beforeEach, describe, expect, it } from 'vitest';
import { clearSession, setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { addendumMock } from './addendum.mock';
import type { ContractAddendumInput } from './contract.types';

/** HĐ nguyên tắc Novotel (ct-nov-2025) có sẵn 2 phụ lục OFFER: v1 (đã bị thay) → v2 (đang dùng). */
const CONTRACT_ID = 'ct-nov-2025';

const baseInput = (overrides: Partial<ContractAddendumInput> = {}): ContractAddendumInput => ({
  number: 'PL-TEST',
  kind: 'OFFER',
  validFrom: '2026-07-01',
  validTo: '2027-06-30',
  ...overrides,
});

describe('addendumMock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-lan');
  });

  describe('listAddenda', () => {
    it('sắp theo loại rồi version giảm, gắn status và priceCount', async () => {
      const list = await addendumMock.listAddenda(CONTRACT_ID);
      expect(list).toHaveLength(2);
      // v2 (đang dùng, chưa superseded) đứng trước v1 vì version giảm.
      expect(list[0].version).toBe(2);
      expect(list[1].version).toBe(1);
      expect(list[0]).toHaveProperty('status');
      expect(list.every((a) => typeof a.priceCount === 'number')).toBe(true);
      // Novotel có bảng giá gắn addendumId cho cả 2 phụ lục (xem seed price-sheets).
      expect(list.some((a) => (a.priceCount ?? 0) > 0)).toBe(true);
    });

    it('HĐ không có phụ lục nào → danh sách rỗng', async () => {
      const list = await addendumMock.listAddenda('ct-fur-2026');
      expect(list).toEqual([]);
    });
  });

  describe('saveAddendum', () => {
    it('tạo phụ lục mới: version = max+1, bản cũ cùng loại chưa bị thay thế trỏ supersededBy sang bản mới', async () => {
      const created = await addendumMock.saveAddendum(CONTRACT_ID, baseInput());
      expect(created.version).toBe(3);
      expect(created.supersededBy).toBeNull();

      const list = await addendumMock.listAddenda(CONTRACT_ID);
      const v2 = list.find((a) => a.version === 2)!;
      expect(v2.supersededBy).toBe(created.id);
    });

    it('ghi nhật ký khi thêm phụ lục mới', async () => {
      const created = await addendumMock.saveAddendum(CONTRACT_ID, baseInput());
      const logs = await mockStore.read((db) => db.auditLogs.filter((l) => l.action === 'thêm phụ lục HĐ'));
      expect(logs[0].target).toContain(created.number);
    });

    it('sửa phụ lục khi truyền id, không đổi version/supersededBy hiện có', async () => {
      const updated = await addendumMock.saveAddendum(
        CONTRACT_ID,
        baseInput({ number: 'PL-02-SUA', note: 'Đã sửa' }),
        'ad-nov-offer-2',
      );
      expect(updated.id).toBe('ad-nov-offer-2');
      expect(updated.number).toBe('PL-02-SUA');
      expect(updated.note).toBe('Đã sửa');
      expect(updated.version).toBe(2);
    });

    it('báo lỗi khi loại phụ lục không có trong danh mục', async () => {
      await expect(
        addendumMock.saveAddendum(CONTRACT_ID, baseInput({ kind: 'KHONG-TON-TAI' })),
      ).rejects.toThrow('không có trong danh mục');
    });

    it('báo lỗi khi loại là HĐ độc lập, không dùng cho phụ lục', async () => {
      await expect(addendumMock.saveAddendum(CONTRACT_ID, baseInput({ kind: 'ANNUAL' }))).rejects.toThrow(
        'không dùng cho phụ lục',
      );
    });

    it('báo lỗi khi ngày hết hiệu lực trước ngày bắt đầu', async () => {
      await expect(
        addendumMock.saveAddendum(CONTRACT_ID, baseInput({ validFrom: '2027-06-30', validTo: '2026-07-01' })),
      ).rejects.toThrow('Ngày hết hiệu lực phải sau ngày bắt đầu');
    });

    it('báo lỗi khi hiệu lực phụ lục nằm ngoài hiệu lực HĐ gốc', async () => {
      await expect(
        addendumMock.saveAddendum(CONTRACT_ID, baseInput({ validFrom: '2020-01-01' })),
      ).rejects.toThrow('Hiệu lực phụ lục phải nằm trong HĐ');
      await expect(
        addendumMock.saveAddendum(CONTRACT_ID, baseInput({ validTo: '2099-12-31' })),
      ).rejects.toThrow('Hiệu lực phụ lục phải nằm trong HĐ');
    });

    it('báo lỗi khi HĐ không tồn tại', async () => {
      await expect(addendumMock.saveAddendum('ct-khong-ton-tai', baseInput())).rejects.toThrow(
        'Không tìm thấy hợp đồng',
      );
    });

    it('báo lỗi khi chưa đăng nhập', async () => {
      clearSession();
      await expect(addendumMock.saveAddendum(CONTRACT_ID, baseInput())).rejects.toThrow(
        'Phiên đăng nhập đã hết',
      );
    });
  });

  describe('deleteAddendum', () => {
    it('xoá phụ lục chưa có bảng giá và nối lại supersededBy của chuỗi', async () => {
      const created = await addendumMock.saveAddendum(CONTRACT_ID, baseInput());
      await addendumMock.deleteAddendum(created.id);
      const list = await addendumMock.listAddenda(CONTRACT_ID);
      expect(list.find((a) => a.id === created.id)).toBeUndefined();
      // v2 từng bị created thay thế; xoá created thì v2 trỏ lại null (supersededBy của created).
      const v2 = list.find((a) => a.version === 2)!;
      expect(v2.supersededBy).toBeNull();
    });

    it('báo lỗi khi phụ lục đang có bảng giá gắn vào', async () => {
      await expect(addendumMock.deleteAddendum('ad-nov-offer-2')).rejects.toThrow(
        'bảng giá — không xoá được',
      );
    });

    it('báo lỗi khi phụ lục không tồn tại', async () => {
      await expect(addendumMock.deleteAddendum('ad-khong-ton-tai')).rejects.toThrow('Không tìm thấy phụ lục');
    });

    it('ghi nhật ký khi xoá phụ lục', async () => {
      const created = await addendumMock.saveAddendum(CONTRACT_ID, baseInput());
      await addendumMock.deleteAddendum(created.id);
      const logs = await mockStore.read((db) => db.auditLogs.filter((l) => l.action === 'xoá phụ lục HĐ'));
      expect(logs[0].target).toContain(created.number);
    });
  });
});
