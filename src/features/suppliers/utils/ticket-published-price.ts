import { formatAmount, formatNumber } from '@/lib/format';
import type { AttractionTicket } from '../services/service-item.types';

/** Preserve the API currency; null means unavailable, never an invented zero or exchange rate. */
export function ticketPublishedPrice(ticket: AttractionTicket) {
  if (ticket.publishedPrice) return ticket.publishedPrice;
  return ticket.publishedPriceVnd == null
    ? null
    : { netPrice: ticket.publishedPriceVnd, currencyCode: 'VND' };
}
export function ticketPublishedLabel(ticket: AttractionTicket): string {
  const price = ticketPublishedPrice(ticket);
  if (!price) return 'Chưa có giá công bố';
  const { currencyCode: currency, netPrice } = price;
  if (currency === 'VND') return `${formatAmount(netPrice, 'VND')} ₫`;
  if (currency === 'USD') return `${formatAmount(netPrice, 'USD')} US$`;
  return `${formatNumber(netPrice, 2)} ${currency}`;
}
