import { httpClient } from '@/lib/http-client';

/** UC-Q06 — dự toán sinh từ báo giá đã xác nhận (BE: /quotations/:id/cost-estimates). Bản chốt, chỉ đọc. */

export interface CostEstimateSummary {
  id: number;
  estimateNumber: string;
  quotationId: number;
  quotationOptionId: number | null;
  currencyCode: string;
  estimatedReceipts: number;
  estimatedCost: number;
  estimatedDifference: number;
}

export interface CostEstimateLine {
  id: number;
  quotationItemId: number;
  dayNumber: number | null;
  description: string;
  categoryCode: string;
  categoryName: string;
  supplierId: number | null;
  supplierName: string | null;
  quantity: number;
  occurrenceCount: number;
  unit: string;
  unitPrice: number;
  currencyCode: string;
  totalAmount: number;
}

export interface CostEstimateDetail extends CostEstimateSummary {
  versionNumber: number;
  quotationNumber: string;
  quotationVersionNumber: number;
  optionCode: string | null;
  optionName: string | null;
  payingGuestCount: number;
  focGuestCount: number;
  exchangeRateBaseCurrency: string;
  exchangeRate: number;
  createdAt: string;
  lines: CostEstimateLine[];
}

const base = (quotationId: string | number) => `/quotations/${quotationId}/cost-estimates`;

export const listCostEstimates = (quotationId: string | number) =>
  httpClient.get<CostEstimateSummary[]>(base(quotationId));

export const getCostEstimate = (quotationId: string | number, estimateId: number) =>
  httpClient.get<CostEstimateDetail>(`${base(quotationId)}/${estimateId}`);

/** Lập dự toán từ phương án đang chọn. BE chỉ cho phép báo giá đã xác nhận và chỉ một lần. */
export const generateCostEstimate = (quotationId: string | number) =>
  httpClient.post<CostEstimateSummary>(base(quotationId), {});
