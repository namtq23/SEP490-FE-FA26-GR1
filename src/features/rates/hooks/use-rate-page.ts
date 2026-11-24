import { useCallback, useMemo } from 'react';
import { useSearchParams } from 'react-router';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { editableServiceTypes } from '@/lib/permissions';
import { SERVICE_TYPE_ORDER } from '@/lib/labels';
import { today } from '@/lib/clock';
import type { ServiceType } from '@/types/common';
import { pickable } from '@/features/settings/utils/pickable';
import { useSuppliers } from '@/features/suppliers/hooks/use-suppliers';
import { ALL } from '../components/RateFilters';
import { DEFAULT_EXCHANGE_RATE } from '../utils/rate-compare';
import { defaultRateView, groupRatesBySupplier, type RateView } from '../utils/rate-grouping';
import { useRateCatalog } from './use-rate-catalog';
import { parseGroupContext, useEffectiveRates } from './use-effective-rates';
import { useRateSearch } from './use-rates';

/** Bộ lọc (URL), chế độ xem và dữ liệu hai chế độ của trang Kho giá. */
export function useRatePage(firstPickedSegment?: string, transportOnly = false) {
  const defaults = useMemo(
    () => ({
      q: '',
      type: ALL,
      region: ALL,
      date: today(),
      segment: ALL,
      valid: '1',
      star: ALL,
      nights: '',
      pax: '',
    }),
    [],
  );
  const { values, setFilter, clear, isFiltered } = useUrlFilters(defaults);
  const [params, setParams] = useSearchParams();
  const catalog = useRateCatalog();
  const { user } = useAuth();
  const allowedTypes = transportOnly
    ? (['vehicle'] as ServiceType[])
    : user
      ? (editableServiceTypes(user) ?? SERVICE_TYPE_ORDER)
      : [];
  const requestedType = values.type === ALL ? undefined : (values.type as ServiceType);
  const type =
    requestedType && allowedTypes.includes(requestedType)
      ? requestedType
      : allowedTypes.length === 1
        ? allowedTypes[0]
        : undefined;
  const displayValues = { ...values, type: type ?? ALL };
  const view: RateView = !type
    ? 'cell'
    : ((params.get('view') as RateView | null) ?? defaultRateView(type, ALL));
  const setView = useCallback(
    (v: RateView) =>
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (v === defaultRateView(type, ALL)) next.delete('view');
          else next.set('view', v);
          return next;
        },
        { replace: true },
      ),
    [setParams, type],
  );

  const base = {
    serviceType: type,
    regionId: values.region === ALL ? undefined : values.region,
    segmentId: values.segment === ALL ? undefined : values.segment,
    useDate: values.date,
    search: values.q.trim() || undefined,
    starTierIds: type === 'hotel' && values.star !== ALL ? values.star.split(',') : undefined,
  };
  const onlyValid = values.valid === '1';
  const flat = useRateSearch({ ...base, onlyValid }, view === 'cell');
  // Theo NCC: lấy cả mùa khác để NCC chưa có giá ngày dùng vẫn hiện (gắn cờ, giá gần nhất).
  const grouped = useRateSearch({ ...base, onlyValid: false }, view === 'supplier');
  const summaries = useSuppliers({ type, regionId: base.regionId });
  // Giá thực (sau quy tắc giá) theo ngày dùng đang lọc + số đêm/số khách + phân khúc; chỉ ở chế độ "Theo ô giá".
  const groupContext = parseGroupContext({
    startDate: values.date,
    nights: values.nights,
    pax: values.pax,
    segmentId: base.segmentId,
  });
  const flatIds = useMemo(() => (flat.data ?? []).map((e) => e.cellId), [flat.data]);
  const effectiveQuery = useEffectiveRates(view === 'cell' ? flatIds : [], groupContext);
  const effective = useMemo(
    () =>
      view === 'cell' && groupContext
        ? { map: effectiveQuery.data ?? new Map(), loading: effectiveQuery.isFetching }
        : undefined,
    [view, groupContext, effectiveQuery.data, effectiveQuery.isFetching],
  );

  const segments = useMemo(
    () =>
      base.segmentId ? catalog.segments.filter((s) => s.id === base.segmentId) : pickable(catalog.segments),
    [catalog.segments, base.segmentId],
  );
  const referenceSegment = base.segmentId ?? firstPickedSegment ?? segments[0]?.id;
  const groups = useMemo(
    () =>
      grouped.data
        ? groupRatesBySupplier(grouped.data, {
            segmentIds: segments.map((s) => s.id),
            onlyValid,
            referenceSegmentId: referenceSegment,
            exchangeRate: DEFAULT_EXCHANGE_RATE,
          })
        : undefined,
    [grouped.data, segments, onlyValid, referenceSegment],
  );
  const summaryMap = useMemo(() => new Map(summaries.data?.map((s) => [s.supplier.id, s])), [summaries.data]);

  return {
    values: displayValues,
    allowedTypes,
    setFilter,
    clear,
    isFiltered,
    catalog,
    type,
    view,
    setView,
    onlyValid,
    flat,
    grouped,
    groups,
    segments,
    referenceSegment,
    summaryMap,
    effective,
    effectiveError: effectiveQuery.isError,
  };
}
