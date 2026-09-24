import type { Hotel, MarketSegment, PriceSheet, Season } from '../../services/price.types';

export type EntryStepKey = 'hotel' | 'season' | 'prices' | 'pdf' | 'submit';

/** done: đã xong · current: bước cần làm tiếp · error: bị trả về · todo: chưa tới */
export type EntryStepState = 'done' | 'current' | 'error' | 'todo';

export interface EntryStep {
  key: EntryStepKey;
  label: string;
  detail: string;
  state: EntryStepState;
}

interface ProgressInput {
  hotel?: Hotel;
  season?: Season;
  segments: MarketSegment[];
  sheet?: PriceSheet;
}

/** Tính trạng thái từng bước nhập bảng giá từ dữ liệu hiện có (thuần, không side-effect). */
export function computeEntryProgress({ hotel, season, segments, sheet }: ProgressInput) {
  const totalCells = (hotel?.roomTypes.length ?? 0) * segments.length;
  const filledCells =
    sheet?.cells.filter(
      (c) =>
        c.commonPrice > 0 &&
        hotel?.roomTypes.some((r) => r.id === c.roomTypeId) &&
        segments.some((s) => s.id === c.segmentId)
    ).length ?? 0;
  const status = sheet?.status;
  const isSubmitted = status === 'pending' || status === 'approved';

  const doneFlags: Record<EntryStepKey, boolean> = {
    hotel: Boolean(hotel),
    season: Boolean(season),
    prices: totalCells > 0 && filledCells >= totalCells,
    pdf: Boolean(sheet?.sourcePdfName),
    submit: isSubmitted,
  };

  const submitDetail =
    status === 'approved'
      ? 'Đã phê duyệt'
      : status === 'pending'
        ? 'Đang chờ duyệt'
        : status === 'returned'
          ? 'Bị trả về · sửa & gửi lại'
          : 'Chưa gửi';

  const base: Omit<EntryStep, 'state'>[] = [
    { key: 'hotel', label: 'Khách sạn', detail: hotel?.name ?? 'Chưa chọn' },
    { key: 'season', label: 'Mùa áp dụng', detail: season?.name ?? 'Chưa chọn' },
    { key: 'prices', label: 'Nhập giá', detail: `${filledCells}/${totalCells} ô giá` },
    { key: 'pdf', label: 'Hợp đồng PDF', detail: sheet?.sourcePdfName ?? 'Chưa đính kèm' },
    { key: 'submit', label: 'Gửi phê duyệt', detail: submitDetail },
  ];

  let currentAssigned = false;
  const steps: EntryStep[] = base.map((step) => {
    if (step.key === 'submit' && status === 'returned') {
      currentAssigned = true;
      return { ...step, state: 'error' };
    }
    if (doneFlags[step.key]) return { ...step, state: 'done' };
    if (!currentAssigned) {
      currentAssigned = true;
      return { ...step, state: 'current' };
    }
    return { ...step, state: 'todo' };
  });

  const doneCount = steps.filter((s) => s.state === 'done').length;
  return { steps, doneCount, total: steps.length, filledCells, totalCells };
}
