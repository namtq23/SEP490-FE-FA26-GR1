import type { ColumnDef } from '@tanstack/react-table';
import { MoneyText } from '@/components/common/MoneyText';
import { formatNumber } from '@/lib/format';
import type { ServiceType } from '@/types/common';
import {
  MEAL_TYPE_LABELS,
  VISA_KIND_LABELS,
  VISA_SERVICE_TIER_LABELS,
  type ServiceItem,
} from '../../services/service-item.types';
import { SUPPLIERS_API } from '../../utils/api-mode';

type Col = ColumnDef<ServiceItem, unknown>;
const n = (v: number, d = 1) => formatNumber(v, Number.isInteger(v) ? 0 : d);
const right = { align: 'right' as const };

/** Cột riêng theo loại (service-pricing.md). */
export function typeColumns(type: ServiceType): Col[] {
  switch (type) {
    case 'hotel':
      return [
        {
          id: 'capacity',
          header: 'Sức chứa',
          meta: right,
          accessorFn: (i) => (i.type === 'hotel' ? i.capacity : 0),
          cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()} khách</span>,
        },
        {
          id: 'area',
          header: 'Diện tích',
          meta: right,
          accessorFn: (i) => (i.type === 'hotel' ? (i.areaM2 ?? 0) : 0),
          cell: ({ getValue }) => (
            <span className="tabular-nums">{getValue<number>() ? `${n(getValue<number>())} m²` : '—'}</span>
          ),
        },
        {
          id: 'desc',
          header: 'Mô tả',
          enableSorting: false,
          cell: ({ row }) => (
            <span className="text-ink-2">
              {row.original.type === 'hotel' ? (row.original.description ?? '—') : ''}
            </span>
          ),
        },
      ];
    case 'vehicle':
      return [
        {
          id: 'km',
          header: 'Km chuẩn',
          meta: right,
          accessorFn: (i) => (i.type === 'vehicle' ? i.standardKm : 0),
          cell: ({ getValue }) => <span className="tabular-nums">{n(getValue<number>())} km</span>,
        },
        {
          id: 'hours',
          header: 'Giờ chuẩn',
          meta: right,
          accessorFn: (i) => (i.type === 'vehicle' ? i.standardHours : 0),
          // Giờ chuẩn luôn > 0; 0 = tuyến cũ chưa ghi giờ.
          cell: ({ getValue }) =>
            getValue<number>() > 0 ? (
              <span className="tabular-nums">{n(getValue<number>())} giờ</span>
            ) : (
              <span className="text-ink-3">—</span>
            ),
        },
        // API thật: tuyến không có số chỗ (thuộc loại xe của từng giá) → hiện điểm đi – điểm đến.
        SUPPLIERS_API
          ? {
              id: 'route',
              header: 'Điểm đi – điểm đến',
              accessorFn: (i) => (i.type === 'vehicle' ? `${i.origin ?? ''} – ${i.destination ?? ''}` : ''),
            }
          : {
              id: 'seats',
              header: 'Loại ghế',
              accessorFn: (i) => (i.type === 'vehicle' ? i.seats : 0),
              cell: ({ getValue }) => <span className="tabular-nums">{getValue<number>()} chỗ</span>,
            },
      ];
    case 'restaurant':
      if (SUPPLIERS_API)
        // API thật: gói menu (menu_package) — giá suất ở bảng giá, ẩm thực thuộc nhà hàng.
        return [
          {
            id: 'meal',
            header: 'Bữa',
            accessorFn: (i) => (i.type === 'restaurant' ? MEAL_TYPE_LABELS[i.mealType] : ''),
          },
          {
            id: 'minGuests',
            header: 'Khách tối thiểu',
            meta: right,
            accessorFn: (i) => (i.type === 'restaurant' ? (i.minimumGuests || i.menuItems?.minPax || 0) : 0),
            cell: ({ getValue }) =>
              getValue<number>() ? (
                <span className="tabular-nums">{getValue<number>()} khách</span>
              ) : (
                <span className="text-ink-3">—</span>
              ),
          },
          {
            id: 'menu',
            header: 'Nội dung menu',
            enableSorting: false,
            cell: ({ row }) => (
              <span className="line-clamp-2 text-ink-2">
                {row.original.type === 'restaurant' ? (row.original.menuContent ?? '—') : ''}
              </span>
            ),
          },
        ];
      return [
        {
          id: 'meal',
          header: 'Bữa',
          accessorFn: (i) => (i.type === 'restaurant' ? MEAL_TYPE_LABELS[i.mealType] : ''),
        },
        {
          id: 'std',
          header: 'Tiêu chuẩn',
          meta: right,
          accessorFn: (i) => (i.type === 'restaurant' ? i.standardUsd : 0),
          cell: ({ getValue }) => <MoneyText value={getValue<number>()} currency="USD" unit="/suất" />,
        },
        { id: 'cuisine', header: 'Ẩm thực', accessorFn: (i) => (i.type === 'restaurant' ? i.cuisine : '') },
        {
          id: 'diet',
          header: 'Ăn kiêng',
          enableSorting: false,
          cell: ({ row }) => (
            <span className="text-ink-2">
              {row.original.type === 'restaurant' && row.original.dietarySupport.length
                ? row.original.dietarySupport.join(', ')
                : '—'}
            </span>
          ),
        },
      ];
    case 'attraction':
      if (SUPPLIERS_API)
        // API thật: loại vé — giá công bố lấy từ bảng giá (giá không HĐ đang hiệu lực), chỉ đọc.
        return [
          {
            id: 'venue',
            header: 'Điểm tham quan',
            accessorFn: (i) => (i.type === 'attraction' ? i.venue : ''),
          },
          {
            id: 'visitor',
            header: 'Đối tượng',
            accessorFn: (i) => (i.type === 'attraction' ? (i.visitorCategory ?? '—') : ''),
          },
          {
            id: 'published',
            header: 'Giá vé áp dụng hiện hành',
            meta: right,
            enableSorting: false,
            cell: ({ row }) => {
              const p = row.original.type === 'attraction' ? row.original.publishedPrice : undefined;
              if (!p) return <span className="text-ink-3">—</span>;
              return p.currencyCode === 'VND' || p.currencyCode === 'USD' ? (
                <MoneyText value={p.netPrice} currency={p.currencyCode} unit="/vé" />
              ) : (
                <span className="tabular-nums">
                  {n(p.netPrice)} {p.currencyCode}
                </span>
              );
            },
          },
        ];
      return [
        {
          id: 'venue',
          header: 'Điểm tham quan',
          accessorFn: (i) => (i.type === 'attraction' ? i.venue : ''),
        },
        { id: 'ticket', header: 'Loại vé', accessorFn: (i) => (i.type === 'attraction' ? i.ticketType : '') },
        {
          id: 'published',
          header: 'Giá công bố',
          meta: right,
          accessorFn: (i) => (i.type === 'attraction' ? i.publishedPriceVnd : 0),
          cell: ({ getValue }) => <MoneyText value={getValue<number>()} currency="VND" unit="/vé" />,
        },
      ];
    case 'visa':
      return [
        {
          id: 'kind',
          header: 'Loại visa',
          // API thật: loại visa theo danh mục visa_type; mock: 3 loại cố định.
          accessorFn: (i) =>
            i.type === 'visa' ? (SUPPLIERS_API ? (i.visaTypeName ?? '—') : VISA_KIND_LABELS[i.visaKind]) : '',
        },
        {
          id: 'airport',
          header: 'Sân bay / Cửa khẩu',
          accessorFn: (i) => (i.type === 'visa' ? (i.airportCode ?? '') : ''),
          cell: ({ getValue }) => (
            <span className="font-mono text-mono">{getValue<string>() || '—'}</span>
          ),
        },
        {
          id: 'tier',
          header: 'Gói dịch vụ',
          accessorFn: (i) => (i.type === 'visa' && i.serviceTier ? VISA_SERVICE_TIER_LABELS[i.serviceTier] : ''),
          cell: ({ getValue }) => getValue<string>() || <span className="text-ink-3">—</span>,
        },
        {
          id: 'countries',
          header: 'Quốc gia',
          enableSorting: false,
          cell: ({ row }) => (
            <span className="font-mono text-mono">
              {row.original.type === 'visa' ? row.original.countries.join(', ') : ''}
            </span>
          ),
        },
        {
          id: 'days',
          header: 'Ngày xử lý',
          meta: right,
          accessorFn: (i) => (i.type === 'visa' ? i.processingDays : 0),
          cell: ({ getValue }) =>
            getValue<number>() > 0 ? (
              <span className="tabular-nums">{getValue<number>()} ngày</span>
            ) : (
              <span className="text-ink-3">—</span>
            ),
        },
      ];
  }
}
