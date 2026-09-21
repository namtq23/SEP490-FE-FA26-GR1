export interface PriceLookupRate {
  id: string;
  sheetId: string;
  sheetCode: string;
  hotelId: string;
  hotelName: string;
  area: string;
  star: 3 | 4 | 5;
  roomType: string;
  capacity: number;
  segment: string;
  segmentCode: string;
  season: string;
  validFrom: string;
  validTo: string;
  contractStatus: 'active' | 'expiring_soon' | 'expired';
  contractNumber: string;
  netVnd: number;
  surchargeVnd: number;
  source: 'offer' | 'common';
  note?: string;
}

export interface PriceLookupService {
  listRates(): Promise<PriceLookupRate[]>;
}
