import { useQuery } from '@tanstack/react-query';
import type { Id } from '@/types/common';
import { sheetRulesService } from '../services/sheet-rules.service';
import { ruleKeys } from './use-rules';

/** Quy tắc áp cho bảng giá; nằm dưới `ruleKeys.all` nên sửa quy tắc là tự tải lại. */
export const useSheetRules = (sheetId: Id | undefined, enabled = true) =>
  useQuery({
    queryKey: [...ruleKeys.all, 'sheet', sheetId ?? ''] as const,
    queryFn: () => sheetRulesService.forSheet(sheetId ?? ''),
    enabled: enabled && !!sheetId,
  });
