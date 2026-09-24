import { useState } from 'react';
import type { Hotel, MarketSegment, PriceCell, PriceSheet, Season } from '../services/price.types';
import { buildPriceGrid, parsePriceGrid, PRICE_XLSX_OPTIONS, type ImportResult } from '../utils/priceSheetExcel';
import { downloadXlsx, readGrid } from '../utils/spreadsheetFile';

interface UsePriceExcelOptions {
  hotel?: Hotel;
  season?: Season;
  segments: MarketSegment[];
  sheet?: PriceSheet;
  applyCells: (cells: PriceCell[]) => void;
  notify: (type: 'success' | 'error', text: string) => void;
}

export interface ImportPreview {
  fileName: string;
  result: ImportResult;
}

/** Luồng Xuất / Nhập bảng giá qua Excel: xuất file mẫu → đọc file → xem trước → áp dụng. */
export function usePriceExcel({ hotel, season, segments, sheet, applyCells, notify }: UsePriceExcelOptions) {
  const [preview, setPreview] = useState<ImportPreview | null>(null);

  const slug = (s: string) =>
    s.normalize('NFD').replace(/\p{Diacritic}/gu, '').replace(/đ/gi, 'd').replace(/[^a-z0-9]+/gi, '_');

  const exportExcel = () => {
    if (!hotel || !season) return;
    downloadXlsx(
      buildPriceGrid({ hotel, season, segments, sheet }),
      `BangGia_${slug(hotel.name)}_${slug(season.name)}.xlsx`,
      PRICE_XLSX_OPTIONS
    );
    notify('success', 'Đã xuất file Excel. Sửa giá trong file rồi bấm "Nhập Excel" để cập nhật lại.');
  };

  const importFile = async (file: File) => {
    if (!hotel || !season) return;
    try {
      const grid = await readGrid(file);
      setPreview({ fileName: file.name, result: parsePriceGrid(grid, { hotel, season, segments, sheet }) });
    } catch (err: unknown) {
      notify('error', err instanceof Error ? err.message : 'Không đọc được file');
    }
  };

  const confirmImport = () => {
    if (!preview) return;
    const { changes } = preview.result;
    applyCells(changes.map((c) => c.after));
    setPreview(null);
    notify('success', `Đã cập nhật ${changes.length} ô giá từ Excel. Nhớ bấm "Lưu nháp" để lưu lại.`);
  };

  return { preview, exportExcel, importFile, confirmImport, closePreview: () => setPreview(null) };
}
