import type { Currency } from '@/types/common';

/** Làm tròn tiền USD tới cent (2 số lẻ), tránh sai số dấu phẩy động. */
export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/** Làm tròn lên tới cent (dùng cho "cần +x US$/pax"). */
export function ceil2(value: number): number {
  return Math.ceil(value * 100 - 1e-9) / 100;
}

/** Quy đổi về USD theo tỷ giá VND/USD của báo giá. */
export function toUsd(amount: number, currency: Currency, exchangeRate: number): number {
  if (currency === 'USD') return amount;
  return exchangeRate > 0 ? amount / exchangeRate : 0;
}

/** Làm tròn giá theo tiền tệ: nghìn đồng với VND, 0,5 với USD (sao chép mùa ±%). */
export function roundPrice(value: number, currency: Currency): number {
  if (currency === 'VND') return Math.round(value / 1000) * 1000;
  return Math.round(value * 2) / 2;
}
