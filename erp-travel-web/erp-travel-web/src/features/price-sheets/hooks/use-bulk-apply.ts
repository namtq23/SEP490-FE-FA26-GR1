import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { toast } from 'sonner';
import { errorMessage } from '@/lib/query';
import type { Id } from '@/types/common';
import { priceSheetService, type SaveCellsMeta } from '../services/price-sheet.service';
import type { PriceCell, PriceCellPatch } from '../services/price-sheet.types';
import { inversePatches } from '../utils/draft-overlay';
import { priceSheetKeys } from './use-price-sheets';

/**
 * Áp nhiều ô một lần (sao chép mùa, nhập Excel, dán khối) → toast kèm "Hoàn tác"
 * (EXPERIENCE › DiffDialog, CopySeasonDialog). Lưu nháp dở trước để giữ thứ tự.
 */
export function useBulkApply(
  sheetId: Id | undefined,
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined,
  flush: () => Promise<boolean>,
) {
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(
    () => queryClient.invalidateQueries({ queryKey: priceSheetKeys.all }),
    [queryClient],
  );

  const apply = useCallback(
    async (patches: PriceCellPatch[], meta: SaveCellsMeta, message: string): Promise<boolean> => {
      if (!sheetId || patches.length === 0) return false;
      setBusy(true);
      try {
        await flush();
        const inverse = inversePatches(cellAt, patches);
        await priceSheetService.saveCells(sheetId, patches, meta);
        await refresh();
        toast.success(message, {
          action: {
            label: 'Hoàn tác',
            onClick: () => {
              void priceSheetService
                .saveCells(sheetId, inverse)
                .then(refresh)
                .then(() => toast.success('Đã hoàn tác'))
                .catch((e: unknown) => toast.error(errorMessage(e)));
            },
          },
        });
        return true;
      } catch (e) {
        toast.error(errorMessage(e));
        return false;
      } finally {
        setBusy(false);
      }
    },
    [sheetId, cellAt, flush, refresh],
  );

  return { apply, busy };
}
