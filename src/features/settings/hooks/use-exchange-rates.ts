import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import { exchangeRatesApi, type ExchangeRateInput } from '../services/exchange-rates.api';

export const exchangeRateKeys = {
  list: ['exchange-rates'] as const,
  current: ['exchange-rates', 'current'] as const,
};
const after = [exchangeRateKeys.list];

export const useExchangeRates = () =>
  useQuery({ queryKey: exchangeRateKeys.list, queryFn: exchangeRatesApi.list });

/** Tỷ giá đang áp hôm nay — màn lập báo giá hiện chỉ xem, không cho seller sửa. */
export const useCurrentExchangeRate = () =>
  useQuery({
    queryKey: exchangeRateKeys.current,
    queryFn: () => exchangeRatesApi.current(),
    staleTime: 60_000,
  });

export const useSaveExchangeRate = () =>
  useServiceMutation(
    ({ id, input }: { id?: number; input: ExchangeRateInput }) =>
      id ? exchangeRatesApi.update(id, input) : exchangeRatesApi.create(input),
    { invalidate: after, successMessage: 'Đã lưu tỷ giá', fieldErrorsInForm: true },
  );

export const useDeleteExchangeRate = () =>
  useServiceMutation((id: number) => exchangeRatesApi.remove(id), {
    invalidate: after,
    successMessage: 'Đã xoá kỳ tỷ giá',
  });
