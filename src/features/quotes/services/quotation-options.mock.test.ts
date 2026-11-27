import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { quotationService } from './quotation.service';

async function bg0142() {
  const rows = await quotationService.list({});
  return rows.find((r) => r.quote.code === 'BG-2026-0142')!.quote;
}
async function bg0138() {
  const rows = await quotationService.list({});
  return rows.find((r) => r.quote.code === 'BG-2026-0138')!.quote;
}

describe('quotationOptionsMock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-thuha');
  });

  describe('rateChoices', () => {
    it('trả các ô Kho giá hợp lệ cho ngày dùng/loại dịch vụ/phân khúc, kèm thuộc tính EN/中文', async () => {
      const choices = await quotationService.rateChoices({
        serviceType: 'hotel',
        useDate: '2026-12-12',
        segmentId: 'seg-east-asia',
        regionId: 'rg-dn',
      });
      expect(choices.length).toBeGreaterThan(0);
      expect(choices.every((c) => c.serviceType === 'hotel')).toBe(true);
      expect(choices.every((c) => c.validity === 'valid')).toBe(true);
      expect(choices.some((c) => c.supplierId === 'sup-novotel')).toBe(true);
    });

    it('lọc theo supplierId khi truyền vào', async () => {
      const choices = await quotationService.rateChoices({
        serviceType: 'hotel',
        useDate: '2026-12-12',
        segmentId: 'seg-east-asia',
        regionId: 'rg-dn',
        supplierId: 'sup-novotel',
      });
      expect(choices.length).toBeGreaterThan(0);
      expect(choices.every((c) => c.supplierId === 'sup-novotel')).toBe(true);
    });
  });

  describe('vehicleChoices', () => {
    it('trả lựa chọn xe cùng NCC + cùng tuyến cho từng dòng xe có NCC', async () => {
      const quote = await bg0142();
      const choices = await quotationService.vehicleChoices(quote.id);
      expect(choices['qi-0142-8']).toBeDefined();
      const list = choices['qi-0142-8'];
      expect(list.length).toBeGreaterThan(0);
      expect(list.every((c) => c.supplierId === 'sup-sontra' && c.serviceType === 'vehicle')).toBe(true);
    });
  });

  describe('replaceItem', () => {
    it('"Đổi" dòng khách sạn sang ô Kho giá khác cùng loại dịch vụ, bỏ áp quy tắc cũ của dòng', async () => {
      const quote = await bg0142();
      const furama = quote.items.find((i) => i.id === 'qi-0142-10')!;
      expect(furama.supplierId).toBe('sup-furama');
      const updated = await quotationService.replaceItem(
        quote.id,
        'qi-0142-10',
        'sh-novotel-td26__novotel-sup__EAST_ASIA',
      );
      const replaced = updated.items.find((i) => i.id === 'qi-0142-10')!;
      expect(replaced.supplierId).toBe('sup-novotel');
      expect(replaced.serviceType).toBe('hotel');
      expect(updated.ruleDecisions.some((d) => d.itemId === 'qi-0142-10')).toBe(false);
    });

    it('báo lỗi khi không tìm thấy ô giá trong Kho giá', async () => {
      const quote = await bg0142();
      await expect(
        quotationService.replaceItem(quote.id, 'qi-0142-10', 'cell-khong-ton-tai'),
      ).rejects.toThrow('Không tìm thấy giá trong Kho giá');
    });

    it('báo lỗi khi đổi sang dịch vụ khác loại', async () => {
      const quote = await bg0142();
      await expect(
        quotationService.replaceItem(
          quote.id,
          'qi-0142-10',
          'sh-sontra-td26__sontra-dad-bn-29__EAST_ASIA',
        ),
      ).rejects.toThrow('Chỉ đổi sang dịch vụ cùng loại');
    });

    it('báo lỗi khi không tìm thấy dòng báo giá', async () => {
      const quote = await bg0142();
      await expect(
        quotationService.replaceItem(quote.id, 'qi-khong-ton-tai', 'sh-novotel-td26__novotel-sup__EAST_ASIA'),
      ).rejects.toThrow('Không tìm thấy dòng báo giá');
    });

    it('không sửa được báo giá chỉ đọc (đã gửi)', async () => {
      const quote = await bg0138();
      await expect(
        quotationService.replaceItem(quote.id, quote.items[0].id, 'cell-x'),
      ).rejects.toThrow('Báo giá chỉ đọc');
    });
  });

  describe('addOptionVariant', () => {
    it('"Thêm làm phương án": thêm lựa chọn vào phương án mới ở cùng nhóm với dòng gốc', async () => {
      const quote = await bg0142();
      const updated = await quotationService.addOptionVariant(
        quote.id,
        'qi-0142-8',
        'sh-sontra-td26__sontra-dad-bn-29__EAST_ASIA',
        'new',
        'Phương án xe riêng',
      );
      const codes = updated.options.map((o) => o.code);
      expect(codes).toContain('C');
      const option = updated.options.find((o) => o.code === 'C');
      expect(option?.name).toBe('Phương án xe riêng');
      const variant = updated.items.find((i) => i.option === 'C' && i.dayNo === 3 && i.serviceType === 'vehicle');
      expect(variant).toBeDefined();
      // Dòng gốc A vẫn còn.
      expect(updated.items.some((i) => i.id === 'qi-0142-8')).toBe(true);
    });

    it('báo lỗi khi target là A (phương án gốc)', async () => {
      const quote = await bg0142();
      await expect(
        quotationService.addOptionVariant(
          quote.id,
          'qi-0142-8',
          'sh-sontra-td26__sontra-dad-bn-29__EAST_ASIA',
          'A',
        ),
      ).rejects.toThrow('Phương án A là phương án gốc');
    });

    it('báo lỗi khi vượt quá số phương án tối đa', async () => {
      const quote = await bg0142();
      // Đã có A, B (novotel) → tạo thêm C rồi thử tạo "new" lần nữa phải lỗi.
      await quotationService.addOptionVariant(
        quote.id,
        'qi-0142-8',
        'sh-sontra-td26__sontra-dad-bn-29__EAST_ASIA',
        'new',
      );
      await expect(
        quotationService.addOptionVariant(
          quote.id,
          'qi-0142-8',
          'sh-sontra-td26__sontra-dad-bn-29__EAST_ASIA',
          'new',
        ),
      ).rejects.toThrow('Tối đa 3 phương án');
    });
  });

  describe('createOption / renameOption / removeOption', () => {
    it('tạo phương án trống mới (kế tiếp A, B hiện có → C)', async () => {
      const quote = await bg0142();
      const updated = await quotationService.createOption(quote.id, 'Cao cấp');
      expect(updated.options.map((o) => o.code)).toEqual(['A', 'B', 'C']);
      expect(updated.options.find((o) => o.code === 'C')?.name).toBe('Cao cấp');
    });

    it('báo lỗi khi đã đủ 3 phương án', async () => {
      const quote = await bg0142();
      await quotationService.createOption(quote.id);
      await expect(quotationService.createOption(quote.id)).rejects.toThrow('Tối đa 3 phương án');
    });

    it('đổi tên phương án, cắt ở 40 ký tự', async () => {
      const quote = await bg0142();
      const longName = 'x'.repeat(60);
      const updated = await quotationService.renameOption(quote.id, 'B', longName);
      const option = updated.options.find((o) => o.code === 'B');
      expect(option?.name).toHaveLength(40);
    });

    it('xoá phương án B cùng các dòng riêng của nó; chọn lại A nếu đang chọn B', async () => {
      const quote = await bg0142();
      await quotationService.updateHeader(quote.id, {});
      const withSelection = await quotationService.setSelectedOption(quote.id, 'B');
      expect(withSelection.selectedOption).toBe('B');
      const updated = await quotationService.removeOption(quote.id, 'B');
      expect(updated.options.some((o) => o.code === 'B')).toBe(false);
      expect(updated.items.some((i) => i.option === 'B')).toBe(false);
      expect(updated.selectedOption).toBe('A');
    });

    it('không xoá được phương án A', async () => {
      const quote = await bg0142();
      await expect(quotationService.removeOption(quote.id, 'A')).rejects.toThrow(
        'Không xoá được phương án A',
      );
    });
  });

  describe('setPaxTiers', () => {
    it('lưu bậc số khách + chính sách FOC hợp lệ', async () => {
      const quote = await bg0142();
      const updated = await quotationService.setPaxTiers(
        quote.id,
        [{ min: 10, max: 19 }, { min: 20, max: 29 }],
        15,
      );
      expect(updated.paxTiers).toEqual([{ min: 10, max: 19 }, { min: 20, max: 29 }]);
      expect(updated.focPerPaying).toBe(15);
    });

    it('báo lỗi khi bậc không hợp lệ (chồng lấn)', async () => {
      const quote = await bg0142();
      await expect(
        quotationService.setPaxTiers(quote.id, [{ min: 10, max: 20 }, { min: 15, max: 25 }], 15),
      ).rejects.toThrow('chồng lên bậc');
    });

    it('báo lỗi khi focPerPaying không phải số nguyên ≥ 1', async () => {
      const quote = await bg0142();
      await expect(
        quotationService.setPaxTiers(quote.id, [{ min: 10, max: 29 }], 0),
      ).rejects.toThrow('Chính sách FOC');
      await expect(
        quotationService.setPaxTiers(quote.id, [{ min: 10, max: 29 }], 2.5),
      ).rejects.toThrow('Chính sách FOC');
    });
  });
});
