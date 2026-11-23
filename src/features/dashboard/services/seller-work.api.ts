import { z } from 'zod';
import { httpClient } from '@/lib/http-client';
import { diffDays } from '@/lib/dates';
import { formatDate, localDateOf } from '@/lib/format';
import type { SellerWork, TaskItem } from './dashboard.types';
import { departuresLink } from '../utils/seller-work';
import { paxText, tasksSubtitle } from '../utils/task-helpers';
import { WorkOverviewResponseFields, overviewToWork } from './work-overview.api';

export interface SellerWorkPages {
  draftPage?: number;
  waitingPage?: number;
  pageSize?: number;
  pendingPage?: number;
  rulePage?: number;
}
const quotation = z.object({
  id: z.number(),
  quotationNumber: z.string(),
  versionNumber: z.number(),
  status: z.enum(['DRAFT', 'READY', 'SENT', 'CONFIRMED']),
  partnerName: z.string(),
  tourName: z.string(),
  startDate: z.string(),
  payingGuestCount: z.number(),
  focGuestCount: z.number(),
  currencyCode: z.string(),
  pricePerPerson: z.number(),
  createdAt: z.string(),
  sentAt: z.string().nullable(),
  validUntil: z.string(),
  appliedVersionId: z.number().nullable(),
  appliedVersionNumber: z.number().nullable(),
  daysToExpiry: z.number(),
  expiry: z.enum(['expired', 'today', 'soon', 'valid']),
  waitingDays: z.number().nullable(),
});
const page = z.object({
  data: z.array(quotation),
  meta: z.object({ page: z.number(), pageSize: z.number(), total: z.number(), totalPages: z.number() }),
});
export const SellerWorkResponseSchema = z.object({
  asOf: z.string(),
  soonExpiringDays: z.number(),
  monthlyQuotationCount: z.number(),
  drafts: page,
  waiting: page,
  departures: z.array(quotation),
  ...WorkOverviewResponseFields,
});
type WorkQuotation = z.infer<typeof quotation>;

function task(q: WorkQuotation, waiting: boolean, asOf: string): TaskItem {
  const id = String(q.id);
  const code = `${q.quotationNumber} · v${q.versionNumber}`;
  const expiry =
    q.expiry === 'expired'
      ? `Đã hết hạn ${formatDate(q.validUntil)}`
      : q.expiry === 'today'
        ? 'Hết hạn hôm nay'
        : `Hạn báo giá ${formatDate(q.validUntil)}`;
  const departurePassed = diffDays(asOf, q.startDate) < 0;
  const applied = q.appliedVersionNumber !== null ? ` · Đang áp dụng v${q.appliedVersionNumber}` : '';
  return {
    id: `${waiting ? 'qs' : 'qd'}-${id}`,
    kind: waiting ? 'quote_waiting' : 'quote_draft',
    title: `${q.partnerName} · ${q.tourName}`,
    code,
    status: { entity: 'quotation', status: waiting ? 'sent' : 'draft' },
    reason: waiting
      ? `${q.sentAt ? `Gửi ${formatDate(localDateOf(q.sentAt))}` : 'Chưa ghi ngày gửi'} · ${q.waitingDays === null ? 'Chưa rõ số ngày chờ' : `Chờ phản hồi ${q.waitingDays} ngày`} · ${expiry}`
      : `Khởi hành ${formatDate(q.startDate)} · ${paxText(q.payingGuestCount, q.focGuestCount)}${applied}`,
    warning: waiting ? undefined : departurePassed ? 'Ngày khởi hành đã qua' : undefined,
    urgency: waiting
      ? q.expiry === 'expired'
        ? 'danger'
        : q.expiry === 'valid'
          ? 'normal'
          : 'warning'
      : departurePassed
        ? 'warning'
        : 'normal',
    action: { label: waiting ? 'Xem báo giá' : 'Tiếp tục soạn', to: `/quotes/${id}` },
    at: q.sentAt ?? q.createdAt,
  };
}

export async function sellerWorkFromApi(pages: SellerWorkPages = {}): Promise<SellerWork> {
  const raw = await httpClient.get<unknown>('/me/work', {
    draftPage: pages.draftPage ?? 1,
    waitingPage: pages.waitingPage ?? 1,
    pageSize: pages.pageSize ?? 10,
    pendingPage: pages.pendingPage ?? 1,
    rulePage: pages.rulePage ?? 1,
  });
  const data = SellerWorkResponseSchema.parse(raw);
  const drafts = { tasks: data.drafts.data.map((q) => task(q, false, data.asOf)), meta: data.drafts.meta };
  const waiting = { tasks: data.waiting.data.map((q) => task(q, true, data.asOf)), meta: data.waiting.meta };
  const overview = overviewToWork(data);
  return {
    role: 'seller',
    subtitle: `${tasksSubtitle(drafts.meta.total + waiting.meta.total)} · ${data.pendingPrices.meta.total} dòng chờ giá · ${data.ruleAlerts.meta.total} báo giá cần kiểm tra`,
    kpis: [
      {
        key: 'quotes',
        label: 'Báo giá trong tháng',
        value: data.monthlyQuotationCount,
        format: 'count',
        link: '/quotes',
      },
    ],
    todo: [...drafts.tasks, ...waiting.tasks],
    queues: { drafts, waiting, pendingPrices: overview.pendingPrices, ruleAlerts: overview.ruleAlerts },
    monthlyFinance: overview.monthlyFinance,
    reminders: overview.reminders,
    departures: data.departures.map((q) => ({
      id: String(q.id),
      code: `${q.quotationNumber} · v${q.versionNumber}`,
      partnerName: q.partnerName,
      departureDate: q.startDate,
      daysLeft: diffDays(data.asOf, q.startDate),
      pax: q.payingGuestCount,
      groupFoc: q.focGuestCount,
      pricePerPaxUsd: q.currencyCode === 'USD' ? q.pricePerPerson : null,
      link: `/quotes/${q.id}`,
    })),
    departuresLink: departuresLink(data.asOf),
  };
}
