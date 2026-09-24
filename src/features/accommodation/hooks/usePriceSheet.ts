import { useState, useEffect, useCallback } from 'react';
import type { Id } from '@/types/common';
import type {
  Hotel,
  Season,
  MarketSegment,
  PriceSheet,
  PriceCell,
  PriceRoomType,
} from '../services/price.types';
import { priceService } from '../services/price.service';

export function usePriceSheet(initialHotelId?: Id, initialSeasonId?: Id) {
  const [hotels, setHotels] = useState<Hotel[]>([]);
  const [seasons, setSeasons] = useState<Season[]>([]);
  const [segments, setSegments] = useState<MarketSegment[]>([]);

  const [selectedHotelId, setSelectedHotelId] = useState<Id>(initialHotelId ?? 'h-01');
  const [selectedSeasonId, setSelectedSeasonId] = useState<Id>(initialSeasonId ?? 's-01');

  const [currentSheet, setCurrentSheet] = useState<PriceSheet>();
  const [isSplitPdfView, setIsSplitPdfView] = useState(false);

  // Active cell for editing in modal
  const [activeCellCoord, setActiveCellCoord] = useState<{ roomTypeId: Id; segmentId: Id } | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();

  // Tải danh mục ban đầu (Khách sạn, Mùa, Phân khúc)
  useEffect(() => {
    async function loadCatalogs() {
      try {
        const [hList, sList, segList] = await Promise.all([
          priceService.getHotels(),
          priceService.getSeasons(),
          priceService.getSegments(),
        ]);
        setHotels(hList);
        setSeasons(sList);
        setSegments(segList);

        if (!initialHotelId && hList.length > 0) {
          setSelectedHotelId(hList[0].id);
        }
        if (!initialSeasonId && sList.length > 0) {
          setSelectedSeasonId(sList[0].id);
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Lỗi tải danh mục');
      }
    }
    loadCatalogs();
  }, [initialHotelId, initialSeasonId]);

  // Tải bảng giá khi đổi Khách sạn hoặc Mùa
  const loadSheet = useCallback(async () => {
    if (!selectedHotelId || !selectedSeasonId) return;
    setLoading(true);
    setError(undefined);
    try {
      const sheet = await priceService.getPriceSheet(selectedHotelId, selectedSeasonId);
      setCurrentSheet(sheet);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi tải bảng giá');
    } finally {
      setLoading(false);
    }
  }, [selectedHotelId, selectedSeasonId]);

  useEffect(() => {
    if (hotels.length > 0 && seasons.length > 0) {
      loadSheet();
    }
  }, [selectedHotelId, selectedSeasonId, hotels.length, seasons.length, loadSheet]);

  const selectedHotel = hotels.find((h) => h.id === selectedHotelId);
  const selectedSeason = seasons.find((s) => s.id === selectedSeasonId);

  // Lấy cell đang active
  const activeCell: PriceCell | undefined = currentSheet && activeCellCoord
    ? currentSheet.cells.find(
        (c) =>
          c.roomTypeId === activeCellCoord.roomTypeId &&
          c.segmentId === activeCellCoord.segmentId
      )
    : undefined;

  const activeRoomType: PriceRoomType | undefined = selectedHotel && activeCellCoord
    ? selectedHotel.roomTypes.find((r) => r.id === activeCellCoord.roomTypeId)
    : undefined;

  const activeSegment: MarketSegment | undefined = activeCellCoord
    ? segments.find((s) => s.id === activeCellCoord.segmentId)
    : undefined;

  // Cập nhật ô giá
  const updateCell = (updatedCell: PriceCell) => {
    if (!currentSheet) return;
    const exists = currentSheet.cells.some(
      (c) => c.roomTypeId === updatedCell.roomTypeId && c.segmentId === updatedCell.segmentId
    );

    let newCells: PriceCell[];
    if (exists) {
      newCells = currentSheet.cells.map((c) =>
        c.roomTypeId === updatedCell.roomTypeId && c.segmentId === updatedCell.segmentId
          ? updatedCell
          : c
      );
    } else {
      newCells = [...currentSheet.cells, updatedCell];
    }

    setCurrentSheet({
      ...currentSheet,
      cells: newCells,
    });
  };

  // Cập nhật nhiều ô giá cùng lúc (vd: nhập từ Excel)
  const applyCells = (updatedCells: PriceCell[]) => {
    if (!currentSheet) return;
    const keyOf = (c: PriceCell) => `${c.roomTypeId}|${c.segmentId}`;
    const byKey = new Map(currentSheet.cells.map((c) => [keyOf(c), c]));
    updatedCells.forEach((c) => byKey.set(keyOf(c), c));
    setCurrentSheet({ ...currentSheet, cells: [...byKey.values()] });
  };

  // Lưu nháp
  const saveDraft = async () => {
    if (!currentSheet) return;
    setSaving(true);
    setError(undefined);
    try {
      const saved = await priceService.saveDraft(currentSheet);
      setCurrentSheet(saved);
      return saved;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể lưu nháp bảng giá');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Gửi phê duyệt
  const submitApproval = async (note?: string) => {
    if (!currentSheet) return;
    setSaving(true);
    setError(undefined);
    try {
      // Lưu lại giá mới nhất trước
      await priceService.saveDraft(currentSheet);
      const submitted = await priceService.submitForApproval(currentSheet.id, note);
      setCurrentSheet(submitted);
      return submitted;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi khi gửi duyệt');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Sao chép giá từ mùa trước
  const copyFromSeason = async (sourceSeasonId: Id, adjustPercent: number) => {
    if (!selectedHotelId || !selectedSeasonId) return;
    setSaving(true);
    try {
      const updated = await priceService.copyFromSeason(
        selectedHotelId,
        selectedSeasonId,
        sourceSeasonId,
        adjustPercent
      );
      setCurrentSheet(updated);
      return updated;
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể sao chép giá');
      throw err;
    } finally {
      setSaving(false);
    }
  };

  // Đính kèm file PDF
  const attachPdf = async (fileName: string, fileSize?: string) => {
    if (!currentSheet) return;
    try {
      const updated = await priceService.attachPdf(currentSheet.id, fileName, fileSize);
      setCurrentSheet(updated);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không thể đính kèm PDF');
    }
  };

  return {
    hotels,
    seasons,
    segments,
    selectedHotelId,
    selectedSeasonId,
    selectedHotel,
    selectedSeason,
    currentSheet,
    activeCell,
    activeRoomType,
    activeSegment,
    isSplitPdfView,
    loading,
    saving,
    error,
    selectHotel: setSelectedHotelId,
    selectSeason: setSelectedSeasonId,
    openCellModal: (roomTypeId: Id, segmentId: Id) => setActiveCellCoord({ roomTypeId, segmentId }),
    closeCellModal: () => setActiveCellCoord(null),
    updateCell,
    applyCells,
    saveDraft,
    submitApproval,
    copyFromSeason,
    attachPdf,
    toggleSplitPdfView: () => setIsSplitPdfView((prev) => !prev),
    reload: loadSheet,
  };
}
