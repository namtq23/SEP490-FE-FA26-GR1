import { isMock } from '@/lib/config';
import type { Id } from '@/types/common';
import { sheetRulesApi } from './sheet-rules.api';
import { sheetRulesMock } from './sheet-rules.mock';
import type { SheetRules } from './sheet-rules.types';

/** Quy tắc áp cho một bảng giá (tab "Quy tắc" ở màn chi tiết Bảng giá). Theo cờ `rules` như quy tắc. */
export interface SheetRulesService {
  forSheet(sheetId: Id): Promise<SheetRules>;
}

export const sheetRulesService: SheetRulesService = isMock('rules') ? sheetRulesMock : sheetRulesApi;
