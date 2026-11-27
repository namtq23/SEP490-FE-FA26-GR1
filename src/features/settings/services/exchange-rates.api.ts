import { httpClient } from '@/lib/http-client';

/** Một kỳ tỷ giá VND/USD do Tổng quản cấu hình (BE: /catalog/exchange-rates). */
export interface ExchangeRatePeriod {
  id: number;
  /** Số VND cho 1 USD. */
  rate: number;
  validFrom: string;
  validTo: string;
  note: string | null;
  updatedByName: string | null;
  updatedAt: string;
}

export interface ExchangeRateInput {
  rate: number;
  validFrom: string;
  validTo: string;
  note: string | null;
}

/** Tỷ giá áp cho một ngày; `period` null = chưa cấu hình kỳ chứa ngày đó. */
export interface CurrentExchangeRate {
  date: string;
  period: ExchangeRatePeriod | null;
}

const P = '/catalog/exchange-rates';
export const exchangeRatesApi = {
  list: () => httpClient.get<ExchangeRatePeriod[]>(P),
  current: (date?: string) =>
    httpClient.get<CurrentExchangeRate>(`${P}/current`, date ? { date } : undefined),
  create: (input: ExchangeRateInput) => httpClient.post<ExchangeRatePeriod>(P, input),
  update: (id: number, input: Partial<ExchangeRateInput>) =>
    httpClient.patch<ExchangeRatePeriod>(`${P}/${id}`, input),
  remove: (id: number) => httpClient.delete<void>(`${P}/${id}`),
};
