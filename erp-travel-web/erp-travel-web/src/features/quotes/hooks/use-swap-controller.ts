import { useMemo, useState } from 'react';
import type { Id } from '@/types/common';
import type { SwapContextValue, SwapPreviewState } from '../components/swap/swap-context';
import { choiceLabel } from '../components/swap/swap-format';
import type { Quotation } from '../services/quotation.types';
import { computeQuotation } from '../utils/pricing';
import type { PricingContext } from '../utils/pricing.types';
import type { BuilderActions } from './use-builder-actions';

interface SwapControllerInput {
  quote: Quotation;
  ctx: PricingContext | undefined;
  actions: BuilderActions;
  regionNames: Map<Id, string>;
  segmentName?: string;
  /** Cuộn tới và tô dòng (dòng vừa thay / dòng phương án mới). */
  showItem: (itemId: Id) => void;
}

/** "Đổi" tại chỗ: ngữ cảnh cho popover + trạng thái xem trước để panel tổng hiện số sau đổi. */
export function useSwapController({
  quote,
  ctx,
  actions,
  regionNames,
  segmentName,
  showItem,
}: SwapControllerInput) {
  const [preview, setPreview] = useState<SwapPreviewState | null>(null);
  const previewCalc = useMemo(
    () => (preview && ctx ? computeQuotation(preview.quote, ctx) : undefined),
    [preview, ctx],
  );

  const value = useMemo<SwapContextValue>(
    () => ({
      quote,
      ctx,
      segmentName,
      regionName: (dayNo) => {
        const regionId = quote.itinerary.find((d) => d.dayNo === dayNo)?.regionId;
        return regionId ? regionNames.get(regionId) : undefined;
      },
      setPreview,
      apply: async (itemId, choice) => {
        setPreview(null);
        const next = await actions.replaceItem(itemId, choice.cellId, choiceLabel(choice));
        if (next) showItem(itemId);
      },
      addVariant: async (itemId, choice, target) => {
        setPreview(null);
        const ids = await actions.addOptionVariant(itemId, choice.cellId, target);
        if (ids[0]) showItem(ids[0]);
      },
    }),
    [quote, ctx, segmentName, regionNames, actions, showItem],
  );

  return { value, preview, previewCalc, clearPreview: () => setPreview(null) };
}
