import { ChevronDown, ChevronUp, Pencil } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { addDays } from '@/lib/dates';
import { formatDate, formatNumber } from '@/lib/format';
import type { MarketSegment } from '@/features/settings/services/catalog.types';
import type { Quotation, QuotationHeaderInput } from '../../services/quotation.types';
import { countryName } from '@/lib/places';
import { headerToFormValues, segmentDefaultMarkup } from '../../utils/quote-form-schema';
import { QuoteHeaderForm } from '../QuoteHeaderForm/QuoteHeaderForm';
import styles from './GroupInfoStrip.module.css';

interface GroupInfoStripProps {
  quote: Quotation;
  segments: MarketSegment[];
  partners: string[];
  editable: boolean;
  onLiveChange: (patch: Partial<QuotationHeaderInput>) => void;
  onRequestEdit?: () => void;
}

function Cell({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className={styles.cell}>
      <p className={styles.label}>{label}</p>
      <p className={styles.value}>{value}</p>
      {sub && <p className={styles.sub}>{sub}</p>}
    </div>
  );
}

/** Dải thông tin đoàn (thu gọn được): xem nhanh 7 ô; "Sửa" mở form tại chỗ, đổi pax/tỷ giá/markup tính lại ngay. */
export function GroupInfoStrip({
  quote,
  segments,
  partners,
  editable,
  onLiveChange,
  onRequestEdit,
}: GroupInfoStripProps) {
  const [open, setOpen] = useState(true);
  const [editing, setEditing] = useState(false);
  const segment = segments.find((s) => s.id === quote.segmentId);
  const lastDay = addDays(quote.departureDate, Math.max(0, quote.days - 1));
  const byMidpoint = segment && segmentDefaultMarkup(segment) === quote.markupPct;

  return (
    <section aria-labelledby="group-info-title" className={styles.root}>
      <div className={styles.header}>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="group-info-body"
          className="text-ink-2"
        >
          {open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}
          <span id="group-info-title" className="text-label tracking-[0.06em]">
            Thông tin đoàn
          </span>
        </Button>
        {editable && !editing && (
          <Button
            variant="link"
            size="sm"
            className="ml-auto"
            onClick={() => {
              if (onRequestEdit) return onRequestEdit();
              setOpen(true);
              setEditing(true);
            }}
          >
            <Pencil aria-hidden /> Sửa
          </Button>
        )}
      </div>
      {open && (
        <div id="group-info-body">
          {editing && editable ? (
            <div className={styles.edit}>
              <QuoteHeaderForm
                mode="edit"
                initial={headerToFormValues(quote)}
                segments={segments}
                partners={partners}
                itemDays={quote.items.map((i) => i.dayNo)}
                onLiveChange={onLiveChange}
                onDone={() => setEditing(false)}
              />
            </div>
          ) : (
            // ≥1280px: một hàng, mỗi ô rộng theo nội dung (ngày đi → ngày về, "20 pax + 1 FOC" không bị cắt).
            <div className={styles.fields}>
              <Cell label="Đối tác" value={quote.partnerName} sub={countryName(quote.partnerCountry)} />
              <Cell
                label="Phân khúc"
                value={segment?.name ?? '—'}
                sub={segment && `markup gợi ý ${segment.markupMinPct}–${segment.markupMaxPct}%`}
              />
              <Cell
                label="Khởi hành"
                value={`${quote.departureDate.slice(0, 4) === lastDay.slice(0, 4) ? formatDate(quote.departureDate).slice(0, 5) : formatDate(quote.departureDate)} → ${formatDate(lastDay)}`}
                sub={`${quote.days} ngày ${quote.nights} đêm`}
              />
              <Cell
                label="Số khách"
                value={`${quote.pax} pax${quote.groupFoc ? ` + ${quote.groupFoc} FOC` : ''}`}
                sub={`${quote.pax + quote.groupFoc} người`}
              />
              <Cell
                label="Tỷ giá"
                value={<MoneyText value={quote.exchangeRate} currency="VND" unit="/US$" />}
              />
              <Cell
                label="Markup chung"
                value={`${formatNumber(quote.markupPct, quote.markupPct % 1 ? 1 : 0)}%`}
                sub={byMidpoint ? 'theo phân khúc' : 'đã sửa tay'}
              />
              <Cell label="Chính sách" value={quote.noShopping ? 'No-shopping' : 'Có mua sắm'} />
              <Cell
                label="FOC NCC"
                value={quote.supplierFocToCustomer ? 'Giảm giá bán' : 'Giữ làm lãi'}
                sub={quote.supplierFocToCustomer ? 'trừ vào SL tính bán' : 'chỉ giảm vốn'}
              />
            </div>
          )}
        </div>
      )}
    </section>
  );
}
