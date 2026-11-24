import { statusMeta } from '@/components/common/StatusBadge';
import { now } from '@/lib/clock';
import { logAudit } from '@/mocks/effects';
import { MockError, newId, requireActor, respond } from '@/mocks/mock-utils';
import { mockStore } from '@/mocks/store';
import type { MockDb } from '@/mocks/db.types';
import {
  calculate,
  cloneQuote,
  editableQuote,
  findQuote,
  nextQuoteCode,
  totalsSnapshot,
  touch,
} from './quotation-helpers.mock';
import { nextRevisionNumber } from '../utils/revision';
import { quotationItemsMock } from './quotation-items.mock';
import { quotationOptionsMock } from './quotation-options.mock';
import type { QuotationRow, QuotationService } from './quotation.service';
import type { FulfilmentStage, Quotation } from './quotation.types';

/** UC-D01: thứ tự bước vận hành sau xác nhận (khớp BE set_quotation_fulfilment_stage). */
const NEXT_STAGE: Record<string, FulfilmentStage> = {
  CONFIRMED: 'PREPARING',
  PREPARING: 'RUNNING',
  RUNNING: 'AWAITING_FEEDBACK',
  AWAITING_FEEDBACK: 'DONE',
};

function toRow(db: Readonly<MockDb>, quote: Quotation): QuotationRow {
  const totals = quote.totalsSnapshot ?? calculate(db, quote).totals;
  return {
    quote,
    ownerName: db.users.find((u) => u.id === quote.ownerId)?.name ?? '',
    segmentName: db.segments.find((s) => s.id === quote.segmentId)?.name ?? '',
    pricePerPaxUsd: totals.pricePerPaxUsd,
    marginPct: totals.marginPct,
  };
}

const WRITE = ['quotations', 'auditLogs'] as const;

export const quotationMock: QuotationService = {
  ...quotationItemsMock,
  ...quotationOptionsMock,
  list: (filter = {}) =>
    respond(() =>
      mockStore.read((db) => {
        const q = filter.search?.trim().toLowerCase();
        return db.quotations
          .filter((x) => !x.supersededById)
          .filter((x) => !filter.ownerId || x.ownerId === filter.ownerId)
          .filter((x) => !filter.status || x.status === filter.status)
          .filter((x) => !filter.segmentId || x.segmentId === filter.segmentId)
          .filter((x) => !q || `${x.code} ${x.partnerName} ${x.tourName}`.toLowerCase().includes(q))
          .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
          .map((x) => toRow(db, x));
      }),
    ),
  get: (id) => respond(() => mockStore.read((db) => findQuote(db as MockDb, id))),
  revisions: (id) =>
    respond(() =>
      mockStore.read((db) => {
        const quote = findQuote(db as MockDb, id);
        return db.quotations.filter((x) => x.code === quote.code).sort((a, b) => a.revision - b.revision);
      }),
    ),
  create: (header) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const actor = requireActor(db);
        const stamp = now();
        const quote: Quotation = {
          ...header,
          id: newId('q'),
          code: nextQuoteCode(db),
          revision: 0,
          status: 'draft',
          options: [{ code: 'A' }],
          selectedOption: 'A',
          itinerary: Array.from({ length: Math.max(1, header.days) }, (_, i) => ({
            dayNo: i + 1,
            title: '',
          })),
          items: [],
          ruleDecisions: [],
          ownerId: actor.id,
          createdAt: stamp,
          updatedAt: stamp,
        };
        db.quotations.push(quote);
        logAudit(db, {
          actorId: actor.id,
          area: 'quotes',
          action: 'tạo báo giá',
          target: `${quote.code} — ${quote.partnerName}`,
        });
        return quote;
      }),
    ),
  updateHeader: (id, header) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        Object.assign(quote, header);
        if (header.days && header.days !== quote.itinerary.length) {
          quote.itinerary = Array.from(
            { length: header.days },
            (_, i) => quote.itinerary[i] ?? { dayNo: i + 1, title: '' },
          );
          quote.items = quote.items.filter((i) => i.dayNo <= header.days!);
        }
        return touch(quote);
      }),
    ),
  updateItinerary: (id, days) =>
    respond(() =>
      mockStore.write(['quotations'], (db) => {
        const quote = editableQuote(db, id);
        quote.itinerary = days;
        return touch(quote);
      }),
    ),
  markSent: (id, reason) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const quote = editableQuote(db, id);
        const calc = calculate(db, quote);
        if (!calc.canSend) throw new MockError(calc.blockers.map((b) => b.message).join(' · '), 'blocked');
        Object.assign(quote, {
          status: 'sent',
          sentAt: now(),
          statusReason: reason?.trim() || undefined,
          totalsSnapshot: totalsSnapshot(calc),
        });
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'quotes',
          action: 'ghi nhận đã gửi',
          target: quote.code,
          before: 'Nháp',
          after: 'Đã gửi',
        });
        return touch(quote);
      }),
    ),
  reopen: (id) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const sent = findQuote(db, id);
        if (sent.status !== 'sent' || sent.supersededById)
          throw new MockError('Chỉ mở lại được báo giá Đã gửi');
        const revision = nextRevisionNumber(db.quotations, sent.code);
        const draft = cloneQuote(sent, {
          revision,
          previousRevisionId: sent.id,
          clonedFromId: undefined,
          ownerId: sent.ownerId,
        });
        db.quotations.push(draft);
        sent.supersededById = draft.id;
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'quotes',
          action: 'mở lại chỉnh sửa',
          target: sent.code,
          after: `Bản sửa ${revision}`,
        });
        return draft;
      }),
    ),
  markUnderReview: (id, reason) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const quote = findQuote(db, id);
        if (!reason.trim()) throw new MockError('Nhập lý do đối tác đang xem xét');
        if (quote.status !== 'sent' || quote.supersededById)
          throw new MockError('Chỉ báo giá Đã gửi mới chuyển sang Đang xem xét');
        Object.assign(quote, { status: 'under_review', statusReason: reason.trim() });
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'quotes',
          action: 'đánh dấu đang xem xét',
          target: quote.code,
          before: 'Đã gửi',
          after: 'Đang xem xét',
        });
        return touch(quote);
      }),
    ),
  confirm: (id, reason) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const quote = findQuote(db, id);
        if ((quote.status !== 'sent' && quote.status !== 'under_review') || quote.supersededById)
          throw new MockError('Chỉ xác nhận được báo giá Đã gửi / Đang xem xét');
        const previous = quote.status === 'sent' ? 'Đã gửi' : 'Đang xem xét';
        quote.status = 'confirmed';
        quote.confirmedAt = now();
        quote.fulfilmentStage = 'CONFIRMED';
        quote.statusReason = reason?.trim() || undefined;
        quote.totalsSnapshot ??= totalsSnapshot(calculate(db, quote));
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'quotes',
          action: 'xác nhận báo giá',
          target: quote.code,
          before: previous,
          after: 'Đã xác nhận',
        });
        return touch(quote);
      }),
    ),
  cancel: (id, reason) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const quote = findQuote(db, id);
        if (!reason.trim()) throw new MockError('Nhập lý do huỷ');
        const cancellable = ['draft', 'sent', 'under_review'].includes(quote.status);
        if (!cancellable || quote.supersededById) throw new MockError('Không huỷ được báo giá này');
        const before = statusMeta('quotation', quote.status).label;
        Object.assign(quote, {
          status: 'cancelled',
          cancelledAt: now(),
          cancelReason: reason,
          statusReason: reason,
        });
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'quotes',
          action: 'huỷ báo giá',
          target: quote.code,
          before,
          after: 'Huỷ',
        });
        return touch(quote);
      }),
    ),
  advanceStage: (id, to, reason) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const quote = findQuote(db, id);
        if (quote.status !== 'confirmed' || !quote.fulfilmentStage)
          throw new MockError('Chỉ đổi bước vận hành khi báo giá đã được khách xác nhận.');
        const isReopen = quote.fulfilmentStage === 'DONE' && to === 'AWAITING_FEEDBACK';
        const isForward = NEXT_STAGE[quote.fulfilmentStage] === to;
        if (!isForward && !isReopen)
          throw new MockError(`Không thể chuyển bước vận hành từ ${quote.fulfilmentStage} sang ${to}`);
        if ((to === 'DONE' || isReopen) && !reason?.trim())
          throw new MockError(
            isReopen ? 'Phải ghi lý do khi mở lại báo giá đã hoàn tất.' : 'Phải ghi lý do khi hoàn tất báo giá.',
          );
        const before = statusMeta('quotationStage', quote.fulfilmentStage).label;
        quote.fulfilmentStage = to;
        quote.completedAt = to === 'DONE' ? now() : isReopen ? undefined : quote.completedAt;
        logAudit(db, {
          actorId: requireActor(db).id,
          area: 'quotes',
          action: 'đổi bước vận hành',
          target: quote.code,
          before,
          after: statusMeta('quotationStage', to).label,
        });
        return touch(quote);
      }),
    ),
  duplicate: (id) =>
    respond(() =>
      mockStore.write([...WRITE], (db) => {
        const actor = requireActor(db);
        const source = findQuote(db, id);
        const copy = cloneQuote(source, {
          code: nextQuoteCode(db),
          revision: 0,
          previousRevisionId: undefined,
          clonedFromId: source.id,
          ownerId: actor.id,
        });
        db.quotations.push(copy);
        logAudit(db, {
          actorId: actor.id,
          area: 'quotes',
          action: 'nhân bản báo giá',
          target: copy.code,
          before: source.code,
        });
        return copy;
      }),
    ),
  partnerSuggestions: () =>
    respond(() =>
      mockStore.read((db) =>
        [...new Set(db.quotations.map((q) => q.partnerName))].sort((a, b) => a.localeCompare(b, 'vi')),
      ),
    ),
};
