import { useMemo } from 'react';
import type { Id } from '@/types/common';
import { quotationService } from '../services/quotation.service';
import type {
  ManualItemInput,
  OptionCode,
  PaxTier,
  Quotation,
  QuotationDay,
} from '../services/quotation.types';
import { newItemIds } from '../utils/draft-ops';
import type { QuoteDraft } from './use-quote-draft';

/**
 * Thao tác rời rạc trên báo giá Nháp — mỗi thao tác lưu phần đang chờ trước (qua `act`),
 * rồi gọi service. Trả id dòng mới khi thêm để cuộn tới dòng đó.
 */
export function useBuilderActions(quote: Quotation, draft: QuoteDraft) {
  const { act } = draft;
  const id = quote.id;

  return useMemo(() => {
    const added = async (run: () => Promise<Quotation>, message: string): Promise<Id[]> => {
      const before = draft.draft ?? quote;
      const next = await act(run, message);
      return next ? newItemIds(before, next) : [];
    };
    return {
      addRateItems: (dayNo: number, cellIds: Id[]) =>
        added(
          () => quotationService.addRateItems(id, dayNo, cellIds),
          `Đã thêm ${cellIds.length} dịch vụ vào Ngày ${dayNo}`,
        ),
      addManualItem: (input: ManualItemInput) =>
        added(
          () => quotationService.addManualItem(id, input),
          `Đã thêm dòng nhập tay vào Ngày ${input.dayNo}`,
        ),
      moveItem: (itemId: Id, dayNo: number) =>
        act(() => quotationService.updateItem(id, itemId, { dayNo }), `Đã chuyển sang Ngày ${dayNo}`),
      duplicateItem: (itemId: Id) =>
        added(() => quotationService.duplicateItem(id, itemId), 'Đã nhân đôi dòng'),
      removeItem: (itemId: Id) => act(() => quotationService.removeItem(id, itemId), 'Đã xoá dòng'),
      selectOption: (code: OptionCode) => act(() => quotationService.setSelectedOption(id, code)),
      /** "Đổi": thay ô giá của dòng. */
      replaceItem: (itemId: Id, cellId: Id, label: string) =>
        act(() => quotationService.replaceItem(id, itemId, cellId), `Đã đổi sang ${label}`),
      /** "Thêm làm phương án" → id dòng mới. */
      addOptionVariant: (itemId: Id, cellId: Id, target: OptionCode | 'new', name?: string) =>
        added(
          () => quotationService.addOptionVariant(id, itemId, cellId, target, name),
          target === 'new' ? 'Đã tạo phương án mới' : `Đã thêm vào phương án ${target}`,
        ),
      createOption: (name?: string) => act(() => quotationService.createOption(id, name), 'Đã tạo phương án'),
      renameOption: (code: OptionCode, name: string) =>
        act(() => quotationService.renameOption(id, code, name), `Đã đổi tên phương án ${code}`),
      removeOption: (code: OptionCode) =>
        act(() => quotationService.removeOption(id, code), `Đã xoá phương án ${code}`),
      setPaxTiers: (tiers: PaxTier[], focPerPaying: number) =>
        act(() => quotationService.setPaxTiers(id, tiers, focPerPaying), 'Đã lưu bậc số khách'),
      /** Bỏ áp / áp lại một quy tắc trên các dòng (bỏ áp cần lý do). */
      setRule: async (ruleId: Id, itemIds: Id[], enabled: boolean, reason?: string) => {
        let last: Quotation | undefined;
        for (const itemId of itemIds) {
          last = await act(() =>
            quotationService.setRuleDecision(id, {
              itemId,
              ruleId,
              enabled,
              reason: enabled ? undefined : reason,
            }),
          );
          if (!last) break;
        }
        return last;
      },
      updateDays: (days: QuotationDay[]) =>
        act(() => quotationService.updateItinerary(id, days), 'Đã lưu lịch trình'),
      addDay: (current: Quotation) =>
        act(
          () =>
            quotationService.updateHeader(id, {
              days: current.days + 1,
              nights: Math.min(current.days, current.nights + 1),
            }),
          `Đã thêm Ngày ${current.days + 1}`,
        ),
    };
  }, [act, draft.draft, id, quote]);
}

export type BuilderActions = ReturnType<typeof useBuilderActions>;
