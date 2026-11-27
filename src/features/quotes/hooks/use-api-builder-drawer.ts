import { useState } from 'react';
import { toast } from 'sonner';
import type { ServiceType } from '@/types/common';
import type { ManualItemInput, Quotation } from '../services/quotation.types';
import type { BackendQuotationDetail } from '../services/quotation-detail.api';
import { quotationRepositoryPrices } from '../services/quotation-rates.api';
import { backendCategory } from '../services/quotation-builder.adapter';
import type { ApiQuotationItemInput, QuotationCommand } from '../services/quotation-workspace.api';

const units: Record<ServiceType, string> = {
  hotel: 'ROOM',
  restaurant: 'MEAL',
  attraction: 'TICKET',
  vehicle: 'TRIP',
  visa: 'PAX',
};
export function useApiBuilderDrawer(
  detail: BackendQuotationDetail,
  act: (command: QuotationCommand) => Promise<Quotation>,
  /** #176: phương án nhận dịch vụ mới (phương án đang sửa, hoặc mọi phương án). Mặc định: phương án đang chọn. */
  targetOptionIds?: () => number[],
) {
  const [drawer, setDrawer] = useState<{ open: boolean; dayNo: number; type?: ServiceType }>({
    open: false,
    dayNo: 1,
  });
  const add = async (input: ApiQuotationItemInput, optionIds: number[]) => {
    const next = await act({ kind: 'add', input, optionIds });
    return next
      .apiDetail!.items.filter((i) => !detail.items.some((old) => old.id === i.id))
      .map((i) => String(i.id));
  };
  const selectedIds = () => {
    if (targetOptionIds) return targetOptionIds();
    const o = detail.options.find((o) => o.isSelected) ?? detail.options[0];
    return o ? [o.id] : [];
  };
  return {
    drawer,
    setDrawer,
    open: (dayNo: number, type?: ServiceType) => setDrawer({ open: true, dayNo: dayNo || 1, type }),
    addManual: async (input: ManualItemInput): Promise<string[]> => {
      try {
        const cost =
          input.currency === detail.currencyCode
            ? input.net
            : input.currency === detail.exchangeRateBaseCurrency
              ? input.net / detail.exchangeRate
              : NaN;
        if (!Number.isFinite(cost)) throw new Error('Thiếu tỷ giá cho tiền tệ nguồn.');
        let optionIds = selectedIds();
        // #175: báo giá có tab phương án (#176) → dịch vụ nhập tay theo phương án đang mở, không theo ô cũ.
        if (input.hotelOption && !targetOptionIds) {
          const option = detail.options.find((o) => o.code === input.hotelOption);
          if (option) optionIds = [option.id];
          else if (input.hotelOption !== 'A') {
            const created = await act({
              kind: 'option',
              code: input.hotelOption,
              name: `Phương án ${input.hotelOption}`,
              itemIds: detail.items.filter((i) => i.isApplied).map((i) => i.id),
            });
            const newOption = created.apiDetail!.options.find((o) => o.code === input.hotelOption)!;
            optionIds = [newOption.id];
            if (!created.apiDetail!.options.some((o) => o.isSelected))
              await act({ kind: 'select', optionId: newOption.id });
          }
        }
        return await add(
          {
            name: `${input.serviceName} · ${input.supplierName}`,
            description: null,
            dayNumber: input.dayNo,
            serviceCategory: backendCategory[input.serviceType],
            unit: units[input.serviceType],
            quantity: input.quantity,
            occurrenceCount: 1,
            supplierFocQuantity: 0,
            costQuantity: input.quantity,
            saleQuantity: input.quantity,
            baseCostUnitPrice: cost,
            // Giá bán theo quy tắc (markup); dòng giá ước tính không nhận phụ thu/giảm giá/FOC.
            salePriceMode: 'AUTO',
            focMode: 'AUTO',
            sourceUnitPrice: input.net,
            sourceCurrencyCode: input.currency,
            conversionRate: input.net > 0 ? cost / input.net : 1,
            priceSource: input.source === 'estimate' ? 'ESTIMATE' : 'REQUESTED',
            isApplied: true,
            ...(input.meals?.length ? { meals: input.meals } : {}),
          },
          optionIds,
        );
      } catch (error) {
        toast.error(error instanceof Error ? error.message : 'Chưa thêm được dịch vụ.');
        return [];
      }
    },
    addRates: async (dayNumber: number, cellIds: string[]): Promise<string[]> => {
      const added: string[] = [];
      try {
        const prices = await quotationRepositoryPrices({ onlyValid: false });
        for (const id of cellIds) {
          const rate = prices.find((p) => p.cellId === id);
          if (!rate) throw new Error(`Giá #${id} không còn trong Kho giá.`);
          const quantity =
            rate.serviceType === 'hotel'
              ? Math.ceil((detail.payingGuestCount + detail.focGuestCount) / 2)
              : rate.serviceType === 'vehicle'
                ? 1
                : detail.payingGuestCount + detail.focGuestCount;
          const cost =
            rate.currency === detail.currencyCode
              ? rate.net
              : rate.currency === detail.exchangeRateBaseCurrency
                ? rate.net / detail.exchangeRate
                : NaN;
          if (!Number.isFinite(cost)) throw new Error('Thiếu tỷ giá cho tiền tệ của giá nguồn.');
          added.push(
            ...(await add(
              {
                name: rate.serviceName || rate.supplierName,
                description: null,
                dayNumber,
                serviceCategory: backendCategory[rate.serviceType],
                servicePriceId: Number(id),
                priceSource: 'REPOSITORY',
                unit: rate.pricingUnit,
                quantity,
                occurrenceCount: 1,
                supplierFocQuantity: 0,
                costQuantity: quantity,
                saleQuantity: quantity,
                // BE áp quy tắc giá (phụ thu, giảm giá, FOC, markup) rồi tính giá bán.
                salePriceMode: 'AUTO',
                focMode: 'AUTO',
                isApplied: true,
              },
              selectedIds(),
            )),
          );
        }
      } catch (error) {
        toast.error(
          `Đã thêm ${added.length}/${cellIds.length} dịch vụ. ${error instanceof Error ? error.message : 'Thử lại các dịch vụ còn lại.'}`,
        );
      }
      return [...new Set(added)];
    },
  };
}
