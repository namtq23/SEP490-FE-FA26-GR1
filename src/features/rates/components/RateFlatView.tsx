import { useMemo, type ReactNode } from 'react';
import { DataTable } from '@/components/common/DataTable';
import type { Id, ISODate, ServiceType } from '@/types/common';
import type { RateEntry } from '../services/rate.types';
import { MAX_BOARD } from '../utils/compare-board';
import { DEFAULT_EXCHANGE_RATE } from '../utils/rate-compare';
import type { EffectiveRate } from '../services/rate-effective.api';
import { rateColumns } from './rate-columns';

interface RateFlatViewProps {
  data: RateEntry[] | undefined;
  isLoading: boolean;
  /** Mục dịch vụ đang chọn so sánh (mọi ô của mục được tô). */
  pickedIds: Id[];
  onToggle: (entry: RateEntry) => void;
  useDate: ISODate;
  type?: ServiceType;
  showSegment: boolean;
  segmentName: (id: Id) => string;
  starTierName: (id?: Id) => string;
  onVersions: (entry: RateEntry) => void;
  onPeek: (entry: RateEntry) => void;
  onOpenSource: (entry: RateEntry) => void;
  /** Giá thực theo ngữ cảnh đoàn (cột "Giá thực"); không có = ẩn cột. */
  effective?: { map: Map<Id, EffectiveRate>; loading: boolean };
  empty: ReactNode;
}

/** Kho giá "Theo ô giá" (bảng phẳng S16): bấm tên NCC/giá → xem nhanh; bấm dòng → ma trận bảng gốc. */
export function RateFlatView(p: RateFlatViewProps) {
  const { pickedIds, onToggle, useDate, type, showSegment, segmentName, starTierName, onVersions, onPeek } =
    p;
  const columns = useMemo(
    () =>
      rateColumns({
        selected: pickedIds,
        selectBy: 'item',
        onToggle,
        max: MAX_BOARD,
        useDate,
        exchangeRate: DEFAULT_EXCHANGE_RATE,
        segmentName,
        starTierName,
        type,
        showSegment,
        onVersions,
        onPeek,
        effective: p.effective,
      }),
    [
      pickedIds,
      onToggle,
      useDate,
      type,
      showSegment,
      segmentName,
      starTierName,
      onVersions,
      onPeek,
      p.effective,
    ],
  );
  const selection = useMemo(
    () =>
      Object.fromEntries(
        (p.data ?? []).filter((e) => pickedIds.includes(e.serviceItemId)).map((e) => [e.cellId, true]),
      ),
    [p.data, pickedIds],
  );
  return (
    <>
      <DataTable
        caption="Kho giá — giá NET đã duyệt"
        density="dense"
        columns={columns}
        data={p.data}
        isLoading={p.isLoading}
        getRowId={(e) => e.cellId}
        rowSelection={selection}
        onRowClick={p.onOpenSource}
        empty={p.empty}
      />
      <p className="text-caption text-ink-3">
        Bấm tên NCC hoặc giá để xem nhanh · so sánh tối đa {MAX_BOARD} mục.
        {p.data?.some((entry) => entry.sheetId) && ' Bấm dòng để mở ma trận chỉ đọc của bảng gốc.'}
      </p>
    </>
  );
}
