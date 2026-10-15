import { createContext, useContext } from 'react';
import type { Id } from '@/types/common';
import type { OptionCode, Quotation, RateChoice } from '../../services/quotation.types';
import type { PricingContext } from '../../utils/pricing.types';

/** Xem trước một lần đổi trong panel tổng (chưa áp). */
export interface SwapPreviewState {
  itemId: Id;
  quote: Quotation;
  /** "Xe 29 chỗ → Xe 45 chỗ". */
  label: string;
}

/** Ngữ cảnh "Đổi" do Trình tạo cung cấp — tránh truyền qua bảng → ngày → dòng. */
export interface SwapContextValue {
  quote: Quotation;
  ctx: PricingContext | undefined;
  regionName: (dayNo: number) => string | undefined;
  segmentName?: string;
  setPreview: (preview: SwapPreviewState | null) => void;
  apply: (itemId: Id, choice: RateChoice) => Promise<void>;
  addVariant: (itemId: Id, choice: RateChoice, target: OptionCode | 'new') => Promise<void>;
}

export const SwapContext = createContext<SwapContextValue | null>(null);

export function useSwapContext(): SwapContextValue | null {
  return useContext(SwapContext);
}
