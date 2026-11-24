import { useMemo } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { ruleKeys } from '@/features/rules/hooks/use-rules';
import { ruleService } from '@/features/rules/services/rule.service';
import { quotationService, type QuotationItemPatch } from '../services/quotation.service';
import type {
  FulfilmentStage,
  ManualItemInput,
  OptionCode,
  Quotation,
  QuotationDay,
  QuotationFilter,
  QuotationHeaderInput,
  RateChoiceQuery,
  RuleDecision,
} from '../services/quotation.types';
import { computeQuotation } from '../utils/pricing';

export const quoteKeys = {
  all: ['quotes'] as const,
  list: (filter: QuotationFilter) => [...quoteKeys.all, 'list', filter] as const,
  detail: (id: Id) => [...quoteKeys.all, 'detail', id] as const,
  revisions: (id: Id) => [...quoteKeys.all, 'revisions', id] as const,
  statusHistory: (id: Id) => [...quoteKeys.all, 'status-history', id] as const,
  partners: () => [...quoteKeys.all, 'partners'] as const,
  choices: (query: RateChoiceQuery) => [...quoteKeys.all, 'choices', query] as const,
  vehicles: (id: Id, version: string) => [...quoteKeys.all, 'vehicle-choices', id, version] as const,
};

export const useQuotations = (filter: QuotationFilter = {}, enabled = true) =>
  useQuery({ queryKey: quoteKeys.list(filter), queryFn: () => quotationService.list(filter), enabled });
export const useQuotation = (id: Id | undefined) =>
  useQuery({
    queryKey: quoteKeys.detail(id ?? ''),
    queryFn: () => quotationService.get(id ?? ''),
    enabled: !!id,
  });
export const useQuotationRevisions = (id: Id | undefined) =>
  useQuery({
    queryKey: quoteKeys.revisions(id ?? ''),
    queryFn: () => quotationService.revisions(id ?? ''),
    enabled: !!id,
  });
/** Lựa chọn thay thế cho "Đổi" (chỉ tải khi mở popover). */
export const useRateChoices = (query: RateChoiceQuery | null) =>
  useQuery({
    queryKey: quoteKeys.choices(query ?? { serviceType: 'hotel', useDate: '', segmentId: '' }),
    queryFn: () => quotationService.rateChoices(query as RateChoiceQuery),
    enabled: !!query,
  });

/** Xe cùng tuyến theo từng dòng xe — đổi loại ghế khi tính bậc pax. Theo phiên bản báo giá đã lưu. */
export const useVehicleChoices = (quote: Pick<Quotation, 'id' | 'updatedAt'> | undefined) =>
  useQuery({
    queryKey: quoteKeys.vehicles(quote?.id ?? '', quote?.updatedAt ?? ''),
    queryFn: () => quotationService.vehicleChoices(quote?.id ?? ''),
    enabled: !!quote,
    placeholderData: keepPreviousData,
  });

export const usePartnerSuggestions = () =>
  useQuery({ queryKey: quoteKeys.partners(), queryFn: quotationService.partnerSuggestions });

/** Tính báo giá phía client (cùng bộ tính với báo cáo) — cập nhật ngay khi đổi pax/tỷ giá/markup. */
export function useQuoteCalculation(quote: Quotation | undefined) {
  const onDate = quote?.departureDate ?? '';
  // Giữ ngữ cảnh cũ khi đổi ngày khởi hành để panel tổng không nháy về trạng thái tải.
  const ctx = useQuery({
    queryKey: ruleKeys.pricingContext(onDate),
    queryFn: () => ruleService.getPricingContext(onDate),
    enabled: !!onDate,
    placeholderData: keepPreviousData,
  });
  const calculation = useMemo(
    () => (quote && ctx.data ? computeQuotation(quote, ctx.data) : undefined),
    [quote, ctx.data],
  );
  return {
    calculation,
    isLoading: ctx.isLoading,
    /** Sàn lãi gộp % (quy tắc dùng chung đã duyệt); null = không có sàn. */
    floorPct: ctx.data?.marginFloorPct ?? null,
    /** Quy tắc đang hiệu lực (tên quy tắc đã bị bỏ áp để áp lại). */
    rules: ctx.data?.rules,
    /** Ngữ cảnh tính giá (xem trước khi đổi, bậc pax). */
    ctx: ctx.data,
  };
}

const invalidate = [quoteKeys.all, ['dashboard'], ['reports'], ['rules']];
const quiet = { invalidate: [quoteKeys.all], successMessage: false as const };

export const useCreateQuotation = () =>
  useServiceMutation((header: QuotationHeaderInput) => quotationService.create(header), {
    invalidate,
    successMessage: (q) => `Đã tạo báo giá ${q.code}`,
  });
export const useUpdateQuotationHeader = () =>
  useServiceMutation(
    ({ id, header }: { id: Id; header: Partial<QuotationHeaderInput> }) =>
      quotationService.updateHeader(id, header),
    quiet,
  );
export const useUpdateItinerary = () =>
  useServiceMutation(
    ({ id, days }: { id: Id; days: QuotationDay[] }) => quotationService.updateItinerary(id, days),
    quiet,
  );
export const useAddRateItems = () =>
  useServiceMutation(
    ({ id, dayNo, cellIds }: { id: Id; dayNo: number; cellIds: Id[] }) =>
      quotationService.addRateItems(id, dayNo, cellIds),
    { invalidate: [quoteKeys.all], successMessage: (q) => `Đã thêm vào báo giá ${q.code}` },
  );
export const useAddManualItem = () =>
  useServiceMutation(
    ({ id, input }: { id: Id; input: ManualItemInput }) => quotationService.addManualItem(id, input),
    quiet,
  );
export const useUpdateQuotationItem = () =>
  useServiceMutation(
    ({ id, itemId, patch }: { id: Id; itemId: Id; patch: QuotationItemPatch }) =>
      quotationService.updateItem(id, itemId, patch),
    quiet,
  );
export const useDuplicateQuotationItem = () =>
  useServiceMutation(
    ({ id, itemId }: { id: Id; itemId: Id }) => quotationService.duplicateItem(id, itemId),
    quiet,
  );
export const useRemoveQuotationItem = () =>
  useServiceMutation(({ id, itemId }: { id: Id; itemId: Id }) => quotationService.removeItem(id, itemId), {
    invalidate: [quoteKeys.all],
    successMessage: 'Đã xoá dòng',
  });
export const useSelectHotelOption = () =>
  useServiceMutation(
    ({ id, code }: { id: Id; code: OptionCode }) => quotationService.setSelectedOption(id, code),
    quiet,
  );
export const useSetRuleDecision = () =>
  useServiceMutation(
    ({ id, decision }: { id: Id; decision: Omit<RuleDecision, 'by' | 'at'> }) =>
      quotationService.setRuleDecision(id, decision),
    quiet,
  );
export const useMarkQuotationSent = () =>
  useServiceMutation(
    ({ id, reason }: { id: Id; reason?: string }) => quotationService.markSent(id, reason),
    { invalidate, successMessage: 'Đã ghi nhận gửi đối tác' },
  );
export const useMarkQuotationUnderReview = () =>
  useServiceMutation(
    ({ id, reason }: { id: Id; reason: string }) => quotationService.markUnderReview(id, reason),
    { invalidate, successMessage: 'Đã chuyển sang Đang xem xét' },
  );
export const useReopenQuotation = () =>
  useServiceMutation(quotationService.reopen, {
    invalidate,
    successMessage: (q) => `Đã tạo Bản sửa ${q.revision}`,
  });
export const useConfirmQuotation = () =>
  useServiceMutation(
    ({ id, reason }: { id: Id; reason?: string }) => quotationService.confirm(id, reason),
    { invalidate, successMessage: 'Đã xác nhận báo giá' },
  );
export const useCancelQuotation = () =>
  useServiceMutation(({ id, reason }: { id: Id; reason: string }) => quotationService.cancel(id, reason), {
    invalidate,
    successMessage: 'Đã huỷ báo giá',
  });
export const useAdvanceQuotationStage = () =>
  useServiceMutation(
    ({ id, to, reason }: { id: Id; to: FulfilmentStage; reason?: string }) =>
      quotationService.advanceStage(id, to, reason),
    { invalidate, successMessage: 'Đã chuyển bước vận hành' },
  );
export const useDuplicateQuotation = () =>
  useServiceMutation(quotationService.duplicate, {
    invalidate,
    successMessage: (q) => `Đã nhân bản thành ${q.code}`,
  });
