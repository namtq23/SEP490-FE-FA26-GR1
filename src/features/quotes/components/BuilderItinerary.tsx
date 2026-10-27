import type { Id, ServiceType } from '@/types/common';
import type { usePricePeek } from '@/features/rates/components/PricePeek';
import type { BuilderActions } from '../hooks/use-builder-actions';
import type { useBuilderView } from '../hooks/use-builder-view';
import type { QuoteDraft } from '../hooks/use-quote-draft';
import type { Quotation, QuotationDay } from '../services/quotation.types';
import { serviceDateOf } from '../utils/item-calc';
import type { QuotationCalculation } from '../utils/pricing.types';
import { optionOf } from '../utils/tour-options';
import { ItineraryTable } from './itinerary/ItineraryTable';
import type { useRuleToggle } from './use-rule-toggle';

interface BuilderItineraryProps {
  quote: Quotation;
  calculation: QuotationCalculation;
  editable: boolean;
  floorPct: number | null;
  regionNames: Map<Id, string>;
  view: ReturnType<typeof useBuilderView>;
  actions: BuilderActions;
  draft: QuoteDraft;
  ruleToggle: ReturnType<typeof useRuleToggle>;
  peek: ReturnType<typeof usePricePeek>;
  onAdd: (dayNo: number, type?: ServiceType) => void;
  onEditDay: (day: QuotationDay) => void;
}

/** Tab "Lịch trình & dịch vụ": nối bảng lịch trình với thao tác của Trình tạo (sửa, phương án, xem nhanh NCC). */
export function BuilderItinerary({ quote, view, actions, draft: d, peek, ...props }: BuilderItineraryProps) {
  return (
    <ItineraryTable
      quote={quote}
      calculation={props.calculation}
      editable={props.editable}
      floorPct={props.floorPct}
      selectedDay={view.selectedDay}
      collapsed={view.collapsed}
      highlightId={view.highlightId}
      regionNames={props.regionNames}
      onSelectDay={view.setSelectedDay}
      onToggleDay={view.toggleDay}
      onToggleAll={view.toggleAll}
      onAdd={props.onAdd}
      onEditDay={props.onEditDay}
      onAddDay={() => void actions.addDay(quote)}
      onEdit={d.editItem}
      onSelectOption={(item) => void actions.selectOption(optionOf(item))}
      onToggleRule={props.ruleToggle.fromRow}
      onMove={(itemId, dayNo) => void actions.moveItem(itemId, dayNo)}
      onDuplicate={(itemId) => void actions.duplicateItem(itemId)}
      onRemove={(itemId) => void actions.removeItem(itemId)}
      onPeek={(item) =>
        item.supplierId &&
        peek.open({
          supplierId: item.supplierId,
          serviceItemId: item.serviceItemId,
          useDate: serviceDateOf(quote.departureDate, item.dayNo),
          segmentId: quote.segmentId,
        })
      }
    />
  );
}
