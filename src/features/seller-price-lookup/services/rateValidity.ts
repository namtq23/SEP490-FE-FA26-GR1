import type { PriceLookupRate } from './priceLookup.types';

export function isRateValid(rate: PriceLookupRate, stayDate: string): boolean {
  const today = new Date();
  const date = stayDate || `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  return rate.contractStatus !== 'expired' && rate.validFrom <= date && date <= rate.validTo;
}
