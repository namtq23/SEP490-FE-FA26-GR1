import { httpClient } from '@/lib/http-client';

/** Một dòng giá của NCC kèm lịch sử (`GET /prices/supplier-prices`): `isActive = false` là giá đã ngừng dùng. */
export interface SupplierPrice {
  id: number;
  serviceCategory: 'ACCOMMODATION' | 'TRANSPORT' | 'VISA' | 'DINING' | 'ATTRACTION';
  serviceName: string | null;
  priceContractId: number | null;
  contractNumber: string | null;
  seasonId: number | null;
  seasonName: string | null;
  marketSegmentId: number | null;
  roomTypeId: number | null;
  vehicleRouteId: number | null;
  visaServiceId: number | null;
  menuPackageId: number | null;
  ticketTypeId: number | null;
  unitPrice: number;
  netPrice: number | null;
  currencyCode: string;
  pricingUnit: string;
  validFrom: string;
  validTo: string;
  isActive: boolean;
  conditions: string | null;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
  updatedAt: string;
}

export const supplierPricesApi = {
  list: (supplierId: string | number) =>
    httpClient.get<SupplierPrice[]>('/prices/supplier-prices', { supplierId: Number(supplierId) }),
};
