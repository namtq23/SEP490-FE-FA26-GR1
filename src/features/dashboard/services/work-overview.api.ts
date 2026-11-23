import { z } from 'zod';
import type { SellerWork, TaskItem } from './dashboard.types';
const quote = z.object({
  id: z.number(),
  quotationNumber: z.string(),
  versionNumber: z.number(),
  partnerName: z.string(),
  tourName: z.string(),
  startDate: z.string(),
});
const issue = z.object({
  code: z.string(),
  message: z.string(),
  itemId: z.number().nullable(),
  itemName: z.string().nullable(),
  dayNumber: z.number().nullable(),
});
const meta = z.object({ page: z.number(), pageSize: z.number(), total: z.number(), totalPages: z.number() });
export const WorkOverviewResponseFields = {
  pendingPrices: z.object({
    data: z.array(
      z.object({
        quotation: quote,
        itemId: z.number(),
        itemName: z.string(),
        dayNumber: z.number().nullable(),
        supplierName: z.string().nullable(),
        reason: z.string(),
      }),
    ),
    meta,
  }),
  ruleAlerts: z.object({ data: z.array(z.object({ quotation: quote, issues: z.array(issue) })), meta }),
  reminders: z.object({
    expiredOffers: z.number(),
    expiringOffers: z.number(),
    overdueDrafts: z.number(),
    departingSoon: z.number(),
  }),
  monthlyFinance: z.object({
    from: z.string(),
    to: z.string(),
    confirmedCount: z.number(),
    currencies: z.array(
      z.object({
        currencyCode: z.string(),
        revenue: z.number(),
        cost: z.number(),
        grossProfit: z.number(),
        marginPct: z.number().nullable(),
        quotationCount: z.number(),
      }),
    ),
  }),
};
export const WorkOverviewSchema = z.object(WorkOverviewResponseFields);
export type WorkOverviewResponse = z.infer<typeof WorkOverviewSchema>;

export function overviewToWork(data: WorkOverviewResponse) {
  const pending: TaskItem[] = data.pendingPrices.data.map((line) => ({
    id: `pending-${line.quotation.id}-${line.itemId}`,
    kind: 'quote_pending_price',
    code: `${line.quotation.quotationNumber} · v${line.quotation.versionNumber}`,
    title: `${line.dayNumber ? `Ngày ${line.dayNumber} · ` : ''}${line.itemName}`,
    reason: `${line.quotation.partnerName} · ${line.supplierName ?? 'Chưa chọn NCC'} · ${line.reason}`,
    urgency: 'warning',
    action: { label: 'Bổ sung giá', to: `/quotes/${line.quotation.id}?item=${line.itemId}` },
  }));
  const rules: TaskItem[] = data.ruleAlerts.data.map(({ quotation: q, issues }) => ({
    id: `rule-${q.id}`,
    kind: 'quote_rule_alert',
    code: `${q.quotationNumber} · v${q.versionNumber}`,
    title: `${q.partnerName} · ${q.tourName}`,
    reason: issues.map((i) => `${i.itemName ? `${i.itemName}: ` : ''}${i.message}`).join(' · '),
    urgency: issues.some((i) => i.code === 'SALE_BELOW_COST') ? 'danger' : 'warning',
    action: {
      label: 'Kiểm tra báo giá',
      to: `/quotes/${q.id}${issues[0]?.itemId ? `?item=${issues[0].itemId}` : ''}`,
    },
  }));
  return {
    pendingPrices: { tasks: pending, meta: data.pendingPrices.meta },
    ruleAlerts: { tasks: rules, meta: data.ruleAlerts.meta },
    monthlyFinance: data.monthlyFinance,
    reminders: data.reminders,
  } satisfies Pick<SellerWork, 'monthlyFinance' | 'reminders'> & {
    pendingPrices: { tasks: TaskItem[]; meta: WorkOverviewResponse['pendingPrices']['meta'] };
    ruleAlerts: { tasks: TaskItem[]; meta: WorkOverviewResponse['ruleAlerts']['meta'] };
  };
}
