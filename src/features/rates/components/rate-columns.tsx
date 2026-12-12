import type { ColumnDef } from '@tanstack/react-table';
import { StatusBadge } from '@/components/common/StatusBadge';
import { addDays } from '@/lib/dates';
import { formatAmount, formatDate } from '@/lib/format';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import type { Id, ISODate, ServiceType } from '@/types/common';
import { formatFocPolicy } from '@/features/quotes/utils/foc';
import type { RateEntry } from '../services/rate.types';
import { approxOther } from '../utils/rate-compare';
import type { EffectiveRate } from '../services/rate-effective.api';
import { EffectivePrice } from './EffectivePrice';
import { RateSelectCell } from './RateSelectCell';
import { RateServiceCell } from './RateServiceCell';

export interface RateColumnContext {
  /** Id đã chọn: ô giá (mặc định) hoặc mục dịch vụ khi `selectBy = 'item'` (bảng so sánh Kho giá). */
  selected: Id[];
  selectBy?: 'cell' | 'item';
  onToggle: (entry: RateEntry) => void;
  /** Giới hạn chọn (Kho giá: 4; ngăn Kho giá trong báo giá: không giới hạn). */
  max?: number;
  useDate: ISODate;
  exchangeRate: number;
  segmentName: (id: Id) => string;
  starTierName: (id?: Id) => string;
  /** Loại đang lọc (undefined = mọi loại → hiện cột Loại, ẩn cột riêng theo loại). */
  type?: ServiceType;
  /** Phân khúc chưa lọc → ghi phân khúc dưới tên dịch vụ. */
  showSegment: boolean;
  onVersions?: (entry: RateEntry) => void;
  /** Bấm tên NCC → xem nhanh (không rời trang). */
  onPeek?: (entry: RateEntry) => void;
  /** Có ngữ cảnh đoàn → thêm cột "Giá thực" (giá sau quy tắc, UC-K01). */
  effective?: { map: Map<Id, EffectiveRate>; loading: boolean };
}

const NOWRAP = { className: 'whitespace-nowrap' };
const NOWRAP_RIGHT = { align: 'right' as const, className: 'whitespace-nowrap' };
/** NET, Quy đổi, Hiệu lực: cả tên cột lẫn giá trị sát lề phải. */
const RIGHT_BOTH = { align: 'right' as const, headerAlign: 'right' as const, className: 'whitespace-nowrap' };

/**
 * Cột bảng dày Kho giá (S16). Cột theo loại đang lọc: Hạng (khách sạn), PT đơn (khách sạn) /
 * Km phát sinh (xe), FOC (khách sạn, nhà hàng, vé); không lọc loại → cột Loại.
 */
export function rateColumns(ctx: RateColumnContext): ColumnDef<RateEntry, unknown>[] {
  const t = ctx.type;
  const extraLabel = t === 'hotel' ? 'PT đơn' : t === 'vehicle' ? 'Km phát sinh' : null;
  const cols: (ColumnDef<RateEntry, unknown> | false)[] = [
    {
      id: 'select',
      enableSorting: false,
      header: () => <span className="sr-only">Chọn</span>,
      cell: ({ row }) => <RateSelectCell entry={row.original} ctx={ctx} />,
      meta: { className: 'w-9' },
    },
    {
      id: 'supplier',
      header: 'NCC',
      accessorFn: (e) => e.supplierName,
      cell: ({ getValue, row }) =>
        ctx.onPeek ? (
          <button
            type="button"
            className="block min-w-40 text-left font-medium text-ink hover:text-primary-ink hover:underline"
            title={`Xem nhanh ${getValue<string>()}`}
            onClick={() => ctx.onPeek?.(row.original)}
          >
            {getValue<string>()}
          </button>
        ) : (
          <span className="block min-w-40 font-medium text-ink">
            {getValue<string>()}
          </span>
        ),
    },
    !t && { id: 'type', header: 'Loại', accessorFn: (e) => SERVICE_TYPE_LABELS[e.serviceType], meta: NOWRAP },
    t === 'hotel' && {
      id: 'tier',
      header: 'Hạng',
      accessorFn: (e) => ctx.starTierName(e.starTierId) || '—',
      meta: NOWRAP,
    },
    {
      id: 'service',
      header: 'Dịch vụ',
      accessorFn: (e) => e.serviceName,
      cell: ({ row }) => <RateServiceCell entry={row.original} ctx={ctx} />,
    },
    {
      id: 'net',
      header: 'NET',
      accessorFn: (e) => e.net,
      cell: ({ row }) => {
        const price = (
          <span className="num font-semibold text-ink">
            {formatAmount(row.original.net, row.original.currency)}
            <span className="ml-1 text-caption font-normal text-ink-3">{row.original.currency}</span>
          </span>
        );
        return ctx.onPeek ? (
          <button
            type="button"
            className="rounded-sm px-1 hover:bg-primary-wash"
            aria-label={`Xem nhanh ${row.original.supplierName} · ${row.original.serviceName}`}
            onClick={() => ctx.onPeek?.(row.original)}
          >
            {price}
          </button>
        ) : (
          price
        );
      },
      meta: RIGHT_BOTH,
    },
    !!ctx.effective && {
      id: 'effective',
      header: 'Giá thực',
      // Sắp xếp theo US$ để không lẫn VND với USD; ô chưa có kết quả xếp cuối.
      accessorFn: (e) => {
        const r = ctx.effective?.map.get(e.cellId);
        if (!r) return Number.POSITIVE_INFINITY;
        return e.currency === 'VND' ? r.effective / ctx.exchangeRate : r.effective;
      },
      cell: ({ row }) => (
        <EffectivePrice
          rate={ctx.effective?.map.get(row.original.cellId)}
          loading={!!ctx.effective?.loading}
        />
      ),
      meta: NOWRAP_RIGHT,
    },
    {
      id: 'approx',
      header: 'Quy đổi',
      accessorFn: (e) => approxOther(e.net, e.currency, ctx.exchangeRate).value,
      cell: ({ row }) => {
        const o = approxOther(row.original.net, row.original.currency, ctx.exchangeRate);
        return (
          <span className="num text-ink-2">
            {formatAmount(o.value, o.currency)} {o.currency === 'USD' ? 'US$' : '₫'}
          </span>
        );
      },
      meta: RIGHT_BOTH,
    },
    !!extraLabel && {
      id: 'extra',
      header: extraLabel,
      accessorFn: (e) => (t === 'hotel' ? e.singleSupplement : e.extraKmPrice) ?? 0,
      cell: ({ row }) => {
        const v = t === 'hotel' ? row.original.singleSupplement : row.original.extraKmPrice;
        return v === null ? (
          <span className="text-ink-3">—</span>
        ) : (
          <span className="num">{formatAmount(v, row.original.currency)}</span>
        );
      },
      meta: NOWRAP_RIGHT,
    },
    (t === 'hotel' || t === 'restaurant' || t === 'attraction') && {
      id: 'foc',
      header: 'FOC',
      accessorFn: (e) => formatFocPolicy(e.focPolicy, e.serviceType) || '—',
      meta: NOWRAP,
    },
    {
      id: 'validity',
      header: 'Hiệu lực',
      accessorFn: (e) => e.validFrom,
      cell: ({ row }) => {
        const e = row.original;
        const suffix =
          e.validity === 'upcoming'
            ? `từ ${formatDate(e.validFrom)}`
            : e.validity === 'expired'
              ? `từ ${formatDate(addDays(e.validTo, 1))}`
              : undefined;
        return <StatusBadge entity="rate" status={e.validity} suffix={suffix} />;
      },
      meta: RIGHT_BOTH,
    },
    {
      id: 'version',
      header: 'Phiên bản',
      accessorFn: (e) => e.sheetVersion,
      cell: ({ row }) =>
        ctx.onVersions && row.original.sheetId ? (
          <button
            type="button"
            className="text-primary underline underline-offset-2 hover:text-primary-ink"
            aria-label={`Lịch sử phiên bản ${row.original.supplierName}`}
            onClick={() => ctx.onVersions?.(row.original)}
          >
            v{row.original.sheetVersion}
          </button>
        ) : (
          <span>{row.original.sheetVersion ? 'v' + row.original.sheetVersion : '—'}</span>
        ),
      meta: NOWRAP,
    },
  ];
  return cols.filter((c): c is ColumnDef<RateEntry, unknown> => !!c);
}
