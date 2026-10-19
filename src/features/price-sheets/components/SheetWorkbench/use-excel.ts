import { useCallback } from 'react';
import { toast } from 'sonner';
import { buildXlsx, downloadBlob, readFileBuffer, readXlsx } from '@/lib/xlsx';
import type { PriceSheetDetail } from '../../services/price-sheet-view.types';
import type { PriceCell } from '../../services/price-sheet.types';
import { buildSheetGrid, parseSheetGrid, sheetFileName } from '../../utils/sheet-excel';
import type { DiffRow } from '../../utils/sheet-diff';

/** Xuất Excel (giá là số) và đọc file nhập → dòng diff (EXPERIENCE › Print & Export). */
export function useSheetExcel(detail: PriceSheetDetail, cells: PriceCell[]) {
  const exportExcel = useCallback(() => {
    const grid = buildSheetGrid(detail.items, detail.segments, cells);
    const blob = buildXlsx(grid, {
      sheetName: 'Bang gia',
      boldRows: [0],
      colWidths: [14, 30, 14, 22, 14, 14, 18, 10, 16, 30],
      freezeRows: 1,
    });
    const name = sheetFileName(detail.supplier.code, detail.season.code, detail.sheet.version);
    downloadBlob(blob, name);
    toast.success(`Đã xuất ${name}`);
  }, [detail, cells]);

  const readImport = useCallback(
    async (file: File): Promise<DiffRow[] | null> => {
      try {
        const grid = await readXlsx(await readFileBuffer(file));
        const rows = parseSheetGrid(grid, {
          items: detail.items,
          segments: detail.segments,
          cells,
          currency: detail.sheet.currency,
        });
        if (rows.length === 0) {
          toast.error('File không có dòng giá nào — dùng mẫu từ "Xuất Excel"');
          return null;
        }
        return rows;
      } catch {
        toast.error('Không đọc được file — chọn file .xlsx xuất từ "Xuất Excel"');
        return null;
      }
    },
    [detail, cells],
  );

  return { exportExcel, readImport };
}
