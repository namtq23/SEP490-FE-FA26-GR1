import { logAudit } from '@/mocks/effects';
import { byId, MockError, newId, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import { diffFields, initialFields } from '@/features/admin/utils/audit-diff';
import { SEGMENT_FIELDS } from '../utils/catalog-audit';
import { normalizeCountries, validateSegment } from '../utils/segment-utils';
import { actorOf, blockDelete, catalogUsage } from './catalog-mock-utils';
import type { CatalogService } from './catalog.service';

type SegmentMock = Pick<
  CatalogService,
  'listSegments' | 'createSegment' | 'updateSegment' | 'setSegmentDisabled' | 'deleteSegment'
>;

/** Phân khúc thị trường: mã duy nhất, tắt thay vì xoá khi đang dùng; mọi lần ghi có Nhật ký. */
export const segmentMock: SegmentMock = {
  listSegments: () =>
    respond(() => mockStore.read((db) => [...db.segments].sort((a, b) => a.sortOrder - b.sortOrder))),
  createSegment: (input) =>
    respond(() =>
      mockStore.write(['segments', 'auditLogs'], (db) => {
        const error = validateSegment({ ...input, id: undefined }, db.segments);
        if (error) throw new MockError(error);
        const sortOrder = Math.max(0, ...db.segments.map((s) => s.sortOrder)) + 1;
        const segment = {
          ...input,
          countries: normalizeCountries(input.countries),
          sortOrder,
          id: newId('seg'),
        };
        db.segments.push(segment);
        const changes = initialFields(segment, SEGMENT_FIELDS);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'thêm phân khúc',
          target: segment.name,
          changes,
        });
        return segment;
      }),
    ),
  updateSegment: (id, input) =>
    respond(() =>
      mockStore.write(['segments', 'auditLogs'], (db) => {
        const error = validateSegment({ ...input, id }, db.segments);
        if (error) throw new MockError(error);
        const segment = byId(db.segments, id, 'phân khúc');
        const before = structuredClone(segment);
        Object.assign(segment, input, {
          countries: normalizeCountries(input.countries),
          sortOrder: before.sortOrder,
        });
        const changes = diffFields(before, segment, SEGMENT_FIELDS);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'sửa phân khúc',
          target: segment.name,
          changes,
        });
        return segment;
      }),
    ),
  setSegmentDisabled: (id, disabled) =>
    respond(() =>
      mockStore.write(['segments', 'auditLogs'], (db) => {
        const segment = byId(db.segments, id, 'phân khúc');
        segment.disabled = disabled || undefined;
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: disabled ? 'tắt phân khúc' : 'bật lại phân khúc',
          target: segment.name,
          changes: [
            {
              field: 'Trạng thái',
              before: disabled ? 'Đang dùng' : 'Đã tắt',
              after: disabled ? 'Đã tắt' : 'Đang dùng',
            },
          ],
        });
        return segment;
      }),
    ),
  deleteSegment: (id) =>
    respond(() =>
      mockStore.write(['segments', 'auditLogs'], (db) => {
        const use = catalogUsage(db).segments[id];
        blockDelete(use?.sheets ?? 0, 'phân khúc', 'bảng giá');
        blockDelete(use?.quotes ?? 0, 'phân khúc', 'báo giá');
        const segment = byId(db.segments, id, 'phân khúc');
        db.segments = db.segments.filter((s) => s.id !== id);
        logAudit(db, {
          actorId: actorOf(db),
          area: 'catalog',
          action: 'xoá phân khúc',
          target: segment.name,
          before: segment.code,
        });
      }),
    ),
};
