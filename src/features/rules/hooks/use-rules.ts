import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id, ISODate } from '@/types/common';
import type { MarkupSource } from '../utils/markup-analysis';
import { ruleService, type ApproveSharedInput } from '../services/rule.service';
import type {
  PriceExceptionInput,
  PriceRuleInput,
  RejectSharedInput,
  RuleStatus,
  SharedRuleInput,
} from '../services/rule.types';

export const ruleKeys = {
  all: ['rules'] as const,
  rules: () => [...ruleKeys.all, 'rules'] as const,
  exceptions: () => [...ruleKeys.all, 'exceptions'] as const,
  shared: () => [...ruleKeys.all, 'shared'] as const,
  pricingContext: (onDate: ISODate) => [...ruleKeys.all, 'pricing-context', onDate] as const,
  samples: () => [...ruleKeys.all, 'samples'] as const,
  markup: (source: MarkupSource) => [...ruleKeys.all, 'markup-analysis', source] as const,
};

export const usePriceRules = () => useQuery({ queryKey: ruleKeys.rules(), queryFn: ruleService.listRules });
export const usePriceExceptions = () =>
  useQuery({ queryKey: ruleKeys.exceptions(), queryFn: ruleService.listExceptions });
export const useSharedRules = () =>
  useQuery({ queryKey: ruleKeys.shared(), queryFn: ruleService.listSharedRules });
export const useRuleSamples = () =>
  useQuery({ queryKey: ruleKeys.samples(), queryFn: ruleService.listSamples, staleTime: 60_000 });
export const useMarkupAnalysis = (source: MarkupSource) =>
  useQuery({ queryKey: ruleKeys.markup(source), queryFn: () => ruleService.markupAnalysis(source) });
export const usePricingContext = (onDate: ISODate | undefined) =>
  useQuery({
    queryKey: ruleKeys.pricingContext(onDate ?? ''),
    queryFn: () => ruleService.getPricingContext(onDate ?? ''),
    enabled: !!onDate,
  });

/** Đổi quy tắc → báo giá, Việc của tôi, thông báo và nhật ký đều tính lại. */
const invalidate = [ruleKeys.all, ['quotes'], ['dashboard'], ['notifications'], ['reports'], ['admin']];

export const useSaveRule = () =>
  useServiceMutation(({ id, input }: { id?: Id; input: PriceRuleInput }) => ruleService.saveRule(input, id), {
    invalidate,
    successMessage: (r) => `Đã lưu quy tắc "${r.name}"`,
  });
export const useSetRuleStatus = () =>
  useServiceMutation(
    ({ id, status }: { id: Id; status: RuleStatus }) => ruleService.setRuleStatus(id, status),
    {
      invalidate,
      successMessage: (r) => (r.status === 'active' ? 'Đã bật quy tắc' : 'Đã tạm tắt quy tắc'),
    },
  );
export const useRuleQuotations = (variant: 'rule' | 'exception', id: Id | undefined) =>
  useQuery({
    queryKey: [...ruleKeys.all, 'quotations', variant, id ?? ''],
    queryFn: () => ruleService.listRuleQuotations(variant, id ?? ''),
    enabled: !!id,
  });
export const useDeleteRule = () =>
  useServiceMutation((id: Id) => ruleService.deleteRule(id), {
    invalidate,
    successMessage: 'Đã xoá quy tắc',
  });
export const useSaveException = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: PriceExceptionInput }) => ruleService.saveException(input, id),
    { invalidate, successMessage: (r) => `Đã lưu ngoại lệ "${r.name}"` },
  );
export const useSetExceptionStatus = () =>
  useServiceMutation(
    ({ id, status }: { id: Id; status: RuleStatus }) => ruleService.setExceptionStatus(id, status),
    {
      invalidate,
      successMessage: (r) => (r.status === 'active' ? 'Đã bật ngoại lệ' : 'Đã tạm tắt ngoại lệ'),
    },
  );
export const useDeleteException = () =>
  useServiceMutation((id: Id) => ruleService.deleteException(id), {
    invalidate,
    successMessage: 'Đã xoá ngoại lệ',
  });
export const useSaveSharedDraft = () =>
  useServiceMutation(
    ({ id, input }: { id?: Id; input: SharedRuleInput }) => ruleService.saveSharedDraft(input, id),
    { invalidate, successMessage: 'Đã lưu nháp quy tắc dùng chung' },
  );
export const useProposeShared = () =>
  useServiceMutation(ruleService.proposeShared, { invalidate, successMessage: 'Đã gửi Tổng quản duyệt' });
export const useApproveShared = () =>
  useServiceMutation(
    ({ id, input }: { id: Id; input: ApproveSharedInput }) => ruleService.approveShared(id, input),
    { invalidate, successMessage: 'Đã duyệt quy tắc dùng chung' },
  );
export const useRejectShared = () =>
  useServiceMutation(
    ({ id, input }: { id: Id; input: RejectSharedInput }) => ruleService.rejectShared(id, input),
    { invalidate, successMessage: 'Đã từ chối quy tắc dùng chung' },
  );
export const useDuplicateShared = () =>
  useServiceMutation(ruleService.duplicateShared, {
    invalidate,
    successMessage: 'Đã nhân bản thành nháp mới',
  });
