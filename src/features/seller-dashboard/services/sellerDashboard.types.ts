import type { QuoteStatus } from '@/features/quotation/services/quotation.types';

export interface SellerQuoteSummary {
  id: string;
  code: string;
  tourName: string;
  partnerName: string;
  departureDate: string;
  pax: number;
  status: QuoteStatus;
  updatedAt: string;
  valueUsd: number;
  warnings: string[];
}

export interface SellerDashboardData {
  total: number;
  draft: number;
  sent: number;
  confirmed: number;
  needReview: SellerQuoteSummary[];
  upcoming: SellerQuoteSummary[];
  recent: SellerQuoteSummary[];
}

export interface SellerDashboardService {
  getDashboard(): Promise<SellerDashboardData>;
}
