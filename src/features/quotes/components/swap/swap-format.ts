import { formatAmount } from '@/lib/format';
import type { RateChoice } from '../../services/quotation.types';

/** "+25,00" / "−3,10" / "0,00" — chênh lệch USD có dấu (dấu trừ thật). */
export function signedUsd(value: number): string {
  if (Math.abs(value) < 0.005) return '0,00';
  return `${value > 0 ? '+' : '−'}${formatAmount(Math.abs(value), 'USD')}`;
}

/** Tên ngắn của lựa chọn: KS = tên KS · hạng phòng; xe = tuyến · số chỗ; khác = dịch vụ · NCC. */
export function choiceNames(choice: RateChoice): { primary: string; secondary: string } {
  if (choice.serviceType === 'hotel') return { primary: choice.supplierName, secondary: choice.serviceName };
  const seats = choice.seats ? ` · ${choice.seats} chỗ` : '';
  return { primary: `${choice.serviceName}${seats}`, secondary: choice.supplierName };
}

export function choiceLabel(choice: RateChoice): string {
  const { primary, secondary } = choiceNames(choice);
  return `${primary} (${secondary})`;
}
