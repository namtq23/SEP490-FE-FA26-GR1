import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { tourResourcesService } from '@/features/tours/services/tour-resources.api';
import type { TourItemInput, ServiceCategory } from '@/features/tours/services/tours.types';
import { addDays } from '@/lib/dates';
import { formatDate, formatNumber } from '@/lib/format';
import {
  supplierQuotationPrices,
  type QuotationPriceOption,
} from '../../services/quotation-price-options.api';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import { FormField } from './WorkspaceForm';

export interface SupplierSelection {
  resource: NonNullable<TourItemInput['resource']>;
  name: string;
  price: QuotationPriceOption | null;
}
const refKeys = {
  ACCOMMODATION: 'roomTypeId',
  DINING: 'menuPackageId',
  ATTRACTION: 'ticketTypeId',
  TRANSPORT: 'vehicleRouteId',
  VISA: 'visaServiceId',
} as const;
const normalize = (value: string) =>
  value
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');

/** Selection stays local until the enclosing item form is saved. */
export function QuotationSupplierPicker({
  detail,
  category,
  dayNumber,
  choose,
  activeOnly = false,
}: {
  detail: BackendQuotationDetail;
  category: string;
  dayNumber: number;
  choose: (selection: SupplierSelection | null) => void;
  activeOnly?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [supplierId, setSupplierId] = useState(0);
  const [resourceId, setResourceId] = useState(0);
  const [vehicleTypeId, setVehicleTypeId] = useState(0);
  const [priceId, setPriceId] = useState('');
  const date = addDays(detail.startDate, dayNumber - 1);
  const suppliers = useQuery({
    queryKey: ['tour-supplier-choices', category],
    queryFn: () => tourResourcesService.suppliers(category),
    enabled: !!category,
  });
  const resources = useQuery({
    queryKey: ['tour-resource-choices', supplierId],
    queryFn: () => tourResourcesService.resources(supplierId),
    enabled: !!supplierId,
  });
  const prices = useQuery({
    queryKey: ['quote-supplier-prices', category, supplierId, date, detail.marketSegmentId],
    queryFn: () => supplierQuotationPrices(category, date, detail.marketSegmentId, supplierId),
    enabled: !!supplierId && !!resourceId,
  });
  const suppliersShown = (suppliers.data ?? [])
    .filter((s) => !activeOnly || s.status !== 'INACTIVE')
    .filter(
      (s) =>
        normalize(`${s.name} ${s.code} ${s.address ?? ''}`).includes(normalize(search)) ||
        s.id === supplierId,
    );
  const rows = (prices.data ?? []).filter(
    (p) =>
      p[refKeys[category as ServiceCategory]] === resourceId &&
      (category !== 'TRANSPORT' || (p.vehicleTypeId ?? null) === (vehicleTypeId || null)) &&
      [detail.currencyCode, detail.exchangeRateBaseCurrency].includes(p.currencyCode),
  );
  const clear = () => {
    setPriceId('');
    choose(null);
  };
  const error = suppliers.error ?? resources.error ?? prices.error;
  return (
    <div className="col-span-full grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
      <p className="col-span-full text-sm text-ink-3">
        Đổi dịch vụ chỉ áp dụng cho báo giá này. Giá theo ngày {formatDate(date)} và phân khúc của đoàn.
      </p>
      <FormField label="Tìm NCC" wide>
        <input
          value={search}
          placeholder="Tên, mã hoặc địa chỉ NCC…"
          onChange={(e) => setSearch(e.target.value)}
        />
      </FormField>
      <FormField label="Nhà cung cấp">
        <select
          aria-label="Nhà cung cấp"
          value={supplierId}
          onChange={(e) => {
            setSupplierId(Number(e.target.value));
            setResourceId(0);
            setVehicleTypeId(0);
            clear();
          }}
          required
        >
          <option value="0">{suppliers.isFetching ? 'Đang tải NCC…' : 'Chọn NCC'}</option>
          {suppliersShown.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </FormField>
      <FormField label={category === 'ACCOMMODATION' ? 'Dịch vụ / hạng phòng' : 'Dịch vụ'}>
        <select
          aria-label={category === 'ACCOMMODATION' ? 'Dịch vụ / hạng phòng' : 'Dịch vụ'}
          value={resourceId}
          disabled={!supplierId || resources.isFetching}
          required
          onChange={(e) => {
            setResourceId(Number(e.target.value));
            clear();
          }}
        >
          <option value="0">{resources.isFetching ? 'Đang tải dịch vụ…' : 'Chọn dịch vụ'}</option>
          {resources.data?.resources.map((r) => (
            <option key={r.id} value={r.id}>
              {r.name}
            </option>
          ))}
        </select>
      </FormField>
      {category === 'TRANSPORT' && (
        <FormField label="Loại xe" wide>
          <select
            value={vehicleTypeId}
            onChange={(e) => {
              setVehicleTypeId(Number(e.target.value));
              clear();
            }}
          >
            <option value="0">Không chỉ định loại xe</option>
            {resources.data?.vehicleTypes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} · {t.seatCapacity} chỗ
              </option>
            ))}
          </select>
        </FormField>
      )}
      <FormField label="Giá cho dịch vụ đã chọn" wide>
        <select
          aria-label="Giá cho dịch vụ đã chọn"
          value={priceId}
          disabled={!resourceId || prices.isFetching}
          required
          onChange={(e) => {
            setPriceId(e.target.value);
            const selected = rows.find((p) => String(p.id) === e.target.value);
            const resource = resources.data?.resources.find((r) => r.id === resourceId);
            if (!resource || !e.target.value) {
              choose(null);
              return;
            }
            choose({
              resource: {
                category: category as ServiceCategory,
                id: resourceId,
                ...(vehicleTypeId ? { vehicleTypeId } : {}),
              },
              name: selected?.serviceName ?? resource.name,
              price: selected ?? null,
            });
          }}
        >
          <option value="">{prices.isFetching ? 'Đang tải giá…' : 'Chọn giá'}</option>
          {rows.map((p) => (
            <option key={p.id} value={p.id}>
              {formatNumber(p.netPrice)} {p.currencyCode}/{p.pricingUnit} ·{' '}
              {p.validFrom ? formatDate(p.validFrom) : '—'}–{p.validTo ? formatDate(p.validTo) : '—'}
            </option>
          ))}
          <option value="manual">Nhập giá đã xác nhận thủ công</option>
        </select>
      </FormField>
      {!!resourceId && !prices.isFetching && !rows.length && !prices.error && (
        <p className="col-span-full text-sm text-ink-3">
          Chưa có giá Kho giá phù hợp. Có thể nhập giá đã xác nhận thủ công; hệ thống không dùng lại giá của
          NCC cũ.
        </p>
      )}
      {supplierId > 0 && !resources.isFetching && resources.data?.resources.length === 0 && (
        <p className="col-span-full text-sm text-ink-3">NCC chưa có dịch vụ để chọn.</p>
      )}
      {error && (
        <div className="col-span-full text-sm text-danger" role="alert">
          {error.message}
          <Button
            type="button"
            variant="link"
            onClick={() => {
              void suppliers.refetch();
              if (supplierId) void resources.refetch();
              if (resourceId) void prices.refetch();
            }}
          >
            Thử lại
          </Button>
        </div>
      )}
    </div>
  );
}
