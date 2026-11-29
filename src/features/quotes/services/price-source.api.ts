import { httpClient } from '@/lib/http-client';

/** Chi tiết một giá trong Kho giá (`GET /prices/service-prices/:id`). Sale có `price.view`. */
export interface PriceSourceDetail {
  id: number;
  unitPrice: number;
  offerPrice: number | null;
  netPrice: number | null;
  currencyCode: string;
  pricingUnit: string;
  validFrom: string;
  validTo: string;
  conditions: string | null;
  priceContractId: number | null;
  contractAddendumId: number | null;
  singleSupplement: number | null;
  focPaidQuantity: number | null;
  focFreeQuantity: number | null;
  extraKmPrice: number | null;
  /** Giá suất ăn: gói menu (BE trả cùng giá). */
  menuPackageId?: number | null;
  updatedAt: string;
}

/** Gói menu của giá nhà hàng (`GET /menu-packages/:id`). Sale có `supplier.view`. */
export interface PriceSourceMenu {
  id: number;
  name: string;
  mealType: string | null;
  minimumGuests: number | null;
  menuContent: string | null;
  menuItems: { minPax?: number | null; items: { name: string }[] } | null;
}

export const fetchMenuPackage = (id: number) => httpClient.get<PriceSourceMenu>(`/menu-packages/${id}`);

export interface PriceSourceAddendum {
  id: number;
  addendumNumber: string;
  validFrom: string;
  validTo: string;
  documentUrl: string | null;
}

/** Hợp đồng giá kèm file/đường dẫn scan (`GET /prices/contracts/:id`). */
export interface PriceSourceContract {
  id: number;
  contractNumber: string;
  validFrom: string;
  validTo: string;
  documentUrl: string | null;
  negotiating: boolean;
  note: string | null;
  addenda: PriceSourceAddendum[];
}

export const fetchServicePrice = (id: number) =>
  httpClient.get<PriceSourceDetail>(`/prices/service-prices/${id}`);

export const fetchPriceContract = (id: number) =>
  httpClient.get<PriceSourceContract>(`/prices/contracts/${id}`);
