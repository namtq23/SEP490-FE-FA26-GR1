import { beforeEach, describe, expect, it } from 'vitest';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { surveyMock } from './survey.mock';

describe('surveyMock', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-lan');
  });

  describe('listBySupplier', () => {
    it('trả danh sách khảo sát của 1 nhà cung cấp, mới nhất trước, kèm điểm/verdict/delta', async () => {
      const list = await surveyMock.listBySupplier('sup-novotel');
      expect(list).toHaveLength(1);
      expect(list[0].survey.id).toBe('sv-novotel-2026-03');
      expect(list[0].surveyorName).toBe('Phạm Ngọc Lan');
      expect(list[0].score).toBeCloseTo(3.85, 2);
      expect(list[0].verdict).toBe('conditional');
      // Không có lần trước cho Novotel nên delta = null.
      expect(list[0].delta).toBeNull();
    });

    it('trả rỗng khi nhà cung cấp không có khảo sát nào', async () => {
      const list = await surveyMock.listBySupplier('sup-does-not-exist');
      expect(list).toEqual([]);
    });

    it('phiếu nháp chỉ tính điểm trên các tiêu chí đã chấm (bỏ qua tiêu chí null)', async () => {
      const list = await surveyMock.listBySupplier('sup-bamboo');
      expect(list).toHaveLength(1);
      expect(list[0].survey.status).toBe('draft');
      // Seed: chỉ 5/8 tiêu chí đã chấm ([4,3,4,4,3]), 3 tiêu chí còn null bị bỏ qua khi tính điểm.
      expect(list[0].score).not.toBeNull();
      expect(list[0].verdict).not.toBeNull();
    });
  });

  describe('get', () => {
    it('trả chi tiết khảo sát kèm tên NCC, tiêu chí, người chấm, người nhận xét và lần trước', async () => {
      const detail = await surveyMock.get('sv-novotel-2026-03');
      expect(detail.survey.id).toBe('sv-novotel-2026-03');
      expect(detail.supplierName).toBe('Novotel Đà Nẵng Premier Han River');
      expect(detail.criteria.length).toBeGreaterThanOrEqual(8);
      expect(detail.surveyorName).toBe('Phạm Ngọc Lan');
      expect(detail.reviewerName).toBe('Lê Minh');
      // Chỉ có 1 khảo sát Novotel trong seed nên không có lần trước.
      expect(detail.previous).toBeNull();
      expect(detail.previousSurveyorName).toBeUndefined();
    });

    it('ném lỗi not_found khi id không tồn tại', async () => {
      await expect(surveyMock.get('sv-khong-ton-tai')).rejects.toThrow('Không tìm thấy phiếu khảo sát');
    });
  });

  describe('prepare', () => {
    it('trả tên NCC, danh sách tiêu chí theo sortOrder và lần khảo sát trước gần nhất', async () => {
      const prepared = await surveyMock.prepare('sup-novotel');
      expect(prepared.supplierName).toBe('Novotel Đà Nẵng Premier Han River');
      expect(prepared.criteria.map((c) => c.sortOrder)).toEqual(
        [...prepared.criteria.map((c) => c.sortOrder)].sort((a, b) => a - b),
      );
      expect(prepared.previous?.id).toBe('sv-novotel-2026-03');
      expect(prepared.previousSurveyorName).toBe('Phạm Ngọc Lan');
    });

    it('previous là null và tên người chấm trước undefined khi nhà cung cấp chưa từng được khảo sát', async () => {
      const prepared = await surveyMock.prepare('sup-does-not-exist');
      expect(prepared.previous).toBeNull();
      expect(prepared.previousSurveyorName).toBeUndefined();
      expect(prepared.supplierName).toBe('');
    });
  });

  describe('listCriteria', () => {
    it('trả toàn bộ tiêu chí khảo sát hệ thống', async () => {
      const criteria = await surveyMock.listCriteria();
      expect(criteria.length).toBeGreaterThanOrEqual(8);
      expect(criteria.map((c) => c.code)).toContain('LOCATION');
    });
  });

  describe('create', () => {
    it('tạo phiếu nháp mới gắn với người đang đăng nhập', async () => {
      const created = await surveyMock.create({
        supplierId: 'sup-novotel',
        surveyDate: '2026-11-20',
        scores: [],
        generalNote: 'Khảo sát mới',
      });
      expect(created.status).toBe('draft');
      expect(created.surveyorId).toBe('u-lan');
      expect(created.id).toMatch(/^sv-/);

      const list = await surveyMock.listBySupplier('sup-novotel');
      expect(list.map((r) => r.survey.id)).toContain(created.id);
    });
  });

  describe('update', () => {
    it('cập nhật được phiếu nháp', async () => {
      const updated = await surveyMock.update('sv-bamboo-2026-10', { generalNote: 'Ghi chú mới' });
      expect(updated.generalNote).toBe('Ghi chú mới');
      expect(updated.updatedAt).toBeTruthy();
    });

    it('ném lỗi read_only khi cố cập nhật phiếu đã nộp', async () => {
      await expect(
        surveyMock.update('sv-mthl-2026-09', { generalNote: 'Sửa phiếu đã nộp' }),
      ).rejects.toThrow('Phiếu đã nộp');
    });

    it('ném lỗi not_found khi id không tồn tại', async () => {
      await expect(surveyMock.update('sv-khong-ton-tai', { generalNote: 'x' })).rejects.toThrow(
        'Không tìm thấy',
      );
    });
  });

  describe('submit', () => {
    it('ném lỗi khi còn tiêu chí chưa chấm', async () => {
      // Bamboo seed: 5/8 tiêu chí đã chấm, còn 3 chưa chấm.
      await expect(surveyMock.submit('sv-bamboo-2026-10')).rejects.toThrow('chưa chấm');
    });

    it('nộp thành công khi đã chấm đủ tiêu chí và báo cho Quản lý bộ phận', async () => {
      const updated = await surveyMock.update('sv-bamboo-2026-10', {
        scores: [
          { criterionId: 'crit-location', score: 4 },
          { criterionId: 'crit-room', score: 3 },
          { criterionId: 'crit-clean', score: 4 },
          { criterionId: 'crit-service', score: 4 },
          { criterionId: 'crit-breakfast', score: 3 },
          { criterionId: 'crit-facility', score: 4 },
          { criterionId: 'crit-safety', score: 5 },
          { criterionId: 'crit-value', score: 4 },
        ],
      });
      expect(updated.status).toBe('draft');

      const submitted = await surveyMock.submit('sv-bamboo-2026-10');
      expect(submitted.status).toBe('submitted');
      expect(submitted.submittedAt).toBeTruthy();

      // Không thể cập nhật/nộp lại phiếu đã nộp.
      await expect(surveyMock.submit('sv-bamboo-2026-10')).rejects.toThrow('Phiếu đã nộp');
    });

    it('ném lỗi not_found khi id không tồn tại', async () => {
      await expect(surveyMock.submit('sv-khong-ton-tai')).rejects.toThrow('Không tìm thấy');
    });
  });

  describe('review', () => {
    beforeEach(() => {
      setSessionUserId('u-minh');
    });

    it('nhận xét phiếu đã nộp thành công, cập nhật trạng thái reviewed', async () => {
      const reviewed = await surveyMock.review('sv-mthl-2026-09', 'Đồng ý, theo dõi thêm.');
      expect(reviewed.status).toBe('reviewed');
      expect(reviewed.reviewerId).toBe('u-minh');
      expect(reviewed.reviewComment).toBe('Đồng ý, theo dõi thêm.');
      expect(reviewed.reviewedAt).toBeTruthy();
    });

    it('ném lỗi khi nhận xét rỗng', async () => {
      await expect(surveyMock.review('sv-mthl-2026-09', '   ')).rejects.toThrow('Nhập nhận xét');
    });

    it('ném lỗi khi phiếu không ở trạng thái Đã nộp (ví dụ phiếu nháp)', async () => {
      await expect(surveyMock.review('sv-bamboo-2026-10', 'Nhận xét')).rejects.toThrow(
        'không ở trạng thái Đã nộp',
      );
    });

    it('ném lỗi khi phiếu không ở trạng thái Đã nộp (đã reviewed rồi)', async () => {
      await expect(surveyMock.review('sv-novotel-2026-03', 'Nhận xét lại')).rejects.toThrow(
        'không ở trạng thái Đã nộp',
      );
    });

    it('ném lỗi not_found khi id không tồn tại', async () => {
      await expect(surveyMock.review('sv-khong-ton-tai', 'Nhận xét')).rejects.toThrow('Không tìm thấy');
    });
  });
});
