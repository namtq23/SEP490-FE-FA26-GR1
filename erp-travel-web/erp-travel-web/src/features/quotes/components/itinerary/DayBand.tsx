import { ChevronDown, ChevronRight, Pencil } from 'lucide-react';
import { DestinationArt } from '@/components/common/DestinationArt';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { formatWeekdayDate } from '@/lib/format';
import type { ISODate } from '@/types/common';
import type { ArtKey } from '@/lib/places';

interface DayBandProps {
  dayNo: number;
  title: string;
  date: ISODate;
  serviceCount: number;
  costUsd: number;
  revenueUsd: number;
  art: ArtKey;
  selected: boolean;
  expanded: boolean;
  editable: boolean;
  contentId: string;
  onToggle: () => void;
  onSelect: () => void;
  onEdit: () => void;
}

/**
 * Dải điểm đến đầu mỗi ngày (destination-band, 56px): chevron thu/mở · "Ngày 1 · Hà Nội" serif +
 * "Thứ Năm 10/12/2026 · 4 dịch vụ" · tổng ngày "vốn … · bán …" · minh hoạ nét vàng. Bấm tiêu đề → chọn
 * ngày (đích của phím `n`); ngày đang chọn có vạch trái teal.
 */
export function DayBand(props: DayBandProps) {
  const { dayNo, title, date, serviceCount, costUsd, revenueUsd, art, selected, expanded } = props;
  return (
    <div className="destination-band" data-selected={selected ? '' : undefined} data-day={dayNo}>
      <Button
        variant="ghost"
        size="icon-xs"
        onClick={props.onToggle}
        aria-expanded={expanded}
        aria-controls={props.contentId}
        aria-label={`${expanded ? 'Thu gọn' : 'Mở'} Ngày ${dayNo}`}
      >
        {expanded ? <ChevronDown aria-hidden /> : <ChevronRight aria-hidden />}
      </Button>
      <button
        type="button"
        onClick={props.onSelect}
        aria-pressed={selected}
        className="min-w-0 rounded-sm text-left focus-visible:outline-2 focus-visible:outline-ring"
      >
        <span className="block truncate font-serif text-section text-ink">
          Ngày {dayNo}
          {title && ` · ${title}`}
        </span>
        <span className="block truncate text-caption text-ink-3">
          {formatWeekdayDate(date)} · {serviceCount} dịch vụ
        </span>
      </button>
      {props.editable && (
        <Button
          variant="ghost"
          size="icon-xs"
          onClick={props.onEdit}
          aria-label={`Sửa tên, khu vực, ghi chú Ngày ${dayNo}`}
        >
          <Pencil aria-hidden />
        </Button>
      )}
      <p className="ml-auto shrink-0 text-caption whitespace-nowrap text-ink-3">
        vốn <MoneyText value={costUsd} currency="USD" hideSymbol className="text-ink-2" />
        <span className="mx-1.5">·</span>
        bán{' '}
        <span className="text-body">
          <MoneyText value={revenueUsd} currency="USD" hideSymbol className="font-semibold text-ink" />
        </span>
      </p>
      <DestinationArt art={art} className="ml-2 self-end" />
    </div>
  );
}
