import { useQuery } from '@tanstack/react-query';
import { USE_MOCK } from '@/lib/config';
import { supplierPricesApi } from '../services/supplier-prices.api';

export const supplierPriceKeys = {
  all: ['supplier-prices'] as const,
  of: (supplierId: string | number) => ['supplier-prices', String(supplierId)] as const,
};

/**
 * Mọi giá của một NCC, gồm lịch sử. Dùng chung cho hồ sơ NCC, khung xem nhanh Kho giá và các trang nhập giá;
 * mutation lưu giá làm mới khoá `supplierPriceKeys.all`. Chỉ có ở API thật.
 */
export const useSupplierPrices = (supplierId: string | number | undefined) =>
  useQuery({
    queryKey: supplierPriceKeys.of(supplierId ?? ''),
    queryFn: () => supplierPricesApi.list(supplierId!),
    enabled: !USE_MOCK && !!supplierId,
    staleTime: 30_000,
  });
