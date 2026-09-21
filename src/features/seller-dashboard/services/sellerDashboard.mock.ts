import { quotationMockService } from '@/features/quotation/services/quotation.mock';
import { quoteTotals, rateWarnings } from '@/features/quotation/services/pricing';
import type { Quotation } from '@/features/quotation/services/quotation.types';
import type { SellerDashboardData, SellerDashboardService, SellerQuoteSummary } from './sellerDashboard.types';

function summary(quote: Quotation): SellerQuoteSummary {
  return {
    id: quote.id,
    code: quote.code,
    tourName: quote.tourName,
    partnerName: quote.partnerName,
    departureDate: quote.departureDate,
    pax: quote.pax,
    status: quote.status,
    updatedAt: quote.updatedAt,
    valueUsd: quoteTotals(quote).revenueUsd,
    warnings: rateWarnings(quote),
  };
}

export const sellerDashboardMockService: SellerDashboardService = {
  async getDashboard(): Promise<SellerDashboardData> {
    const { items, total } = await quotationMockService.list({ page: 1, pageSize: 1000 });
    const rows = items.map(summary);
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    return {
      total,
      draft: rows.filter((item) => item.status === 'draft').length,
      sent: rows.filter((item) => item.status === 'sent').length,
      confirmed: rows.filter((item) => item.status === 'confirmed').length,
      needReview: rows.filter((item) => item.warnings.length > 0 && item.status !== 'confirmed').slice(0, 5),
      upcoming: rows.filter((item) => item.departureDate >= today).sort((a, b) => a.departureDate.localeCompare(b.departureDate)).slice(0, 5),
      recent: [...rows].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 5),
    };
  },
};
