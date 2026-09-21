import type { HotelOption, QuotationDraft } from './quotation.types';

export function hotelCostVnd(option: HotelOption): number {
  return option.rooms * option.nights * option.netVndPerRoomNight;
}

export function quoteTotals(quote: QuotationDraft) {
  const selected = quote.hotelOptions.find((hotel) => hotel.id === quote.selectedHotelId);
  const pax = Math.max(0, quote.pax);
  const hotelVnd = selected ? hotelCostVnd(selected) : 0;
  const otherVnd = pax * Math.max(0, quote.otherCostVndPerPax);
  const costVnd = hotelVnd + otherVnd;
  const rate = quote.exchangeRateVnd > 0 ? quote.exchangeRateVnd : 1;
  const costUsd = costVnd / rate;
  const revenueUsd = pax * Math.max(0, quote.sellingUsdPerPax);
  const profitUsd = revenueUsd - costUsd;
  return {
    hotelVnd,
    otherVnd,
    costVnd,
    costUsd,
    revenueUsd,
    profitUsd,
    profitUsdPerPax: pax > 0 ? profitUsd / pax : 0,
    marginPercent: revenueUsd > 0 ? (profitUsd / revenueUsd) * 100 : 0,
  };
}

export function rateWarnings(quote: QuotationDraft): string[] {
  const warnings: string[] = [];
  const selected = quote.hotelOptions.find((hotel) => hotel.id === quote.selectedHotelId);
  if (!selected) return ['Chưa chọn phương án khách sạn để tính giá.'];
  if (selected.source === 'estimated') warnings.push('Giá khách sạn đang là ước tính, cần xác nhận lại trước khi chốt.');
  if (selected.source === 'requested') warnings.push('Giá khách sạn đang chờ nhà cung cấp phản hồi.');
  if ((selected.source === 'contract' || selected.source === 'offer') && !selected.validUntil) {
    warnings.push('Chưa nhập thời hạn hiệu lực của giá khách sạn.');
  }
  if (selected.validUntil && quote.departureDate && selected.validUntil < quote.departureDate) {
    warnings.push('Ngày khởi hành nằm ngoài thời hạn giá đã nhập.');
  }
  if (quote.sellingUsdPerPax > 0 && quoteTotals(quote).profitUsd < 0) {
    warnings.push('Giá bán hiện thấp hơn tổng chi phí ước tính.');
  }
  return warnings;
}
