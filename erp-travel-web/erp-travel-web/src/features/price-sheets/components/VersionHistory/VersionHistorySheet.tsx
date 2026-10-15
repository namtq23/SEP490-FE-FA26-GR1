import { useQueryClient } from '@tanstack/react-query';
import { GitCompare } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { errorMessage } from '@/lib/query';
import type { Id } from '@/types/common';
import { useRateVersions } from '@/features/rates/hooks/use-rates';
import type { RateVersion } from '@/features/rates/services/rate.types';
import { priceSheetKeys } from '../../hooks/use-price-sheets';
import { priceSheetService } from '../../services/price-sheet.service';
import { ROW_HEADER_LABELS } from '../../utils/cell-display';
import { versionDiff } from '../../utils/version-diff';
import { DiffDialog } from '../DiffDialog';
import type { DiffRow } from '../../utils/sheet-diff';
import { VersionRow } from './VersionRow';

interface VersionHistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId?: Id;
  supplierName?: string;
  currentSheetId?: Id;
  /** Mở bảng (ma trận chỉ đọc). */
  onOpenSheet?: (sheetId: Id) => void;
}

interface Compare {
  rows: DiffRow[];
  title: string;
  oldLabel: string;
  newLabel: string;
  serviceLabel: string;
  currency: 'VND' | 'USD';
}

const label = (v: RateVersion) => `${v.seasonName ?? ''} v${v.version}`;

/** Lịch sử phiên bản theo NCC (VersionHistory): trạng thái, hiệu lực, người duyệt; chọn 2 → So sánh (chỉ đọc). */
export function VersionHistorySheet(p: VersionHistorySheetProps) {
  const versions = useRateVersions(p.open ? p.supplierId : undefined);
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<Id[]>([]);
  const [compare, setCompare] = useState<Compare | null>(null);

  const load = (id: Id) =>
    queryClient.fetchQuery({ queryKey: priceSheetKeys.detail(id), queryFn: () => priceSheetService.get(id) });

  const runCompare = async (a: RateVersion, b: RateVersion) => {
    try {
      const [older, newer] = (a.effectiveFrom ?? '9999') <= (b.effectiveFrom ?? '9999') ? [a, b] : [b, a];
      const [oldDetail, newDetail] = await Promise.all([load(older.sheetId), load(newer.sheetId)]);
      setCompare({
        rows: versionDiff(oldDetail, newDetail),
        title: `So sánh ${label(older)} → ${label(newer)}`,
        oldLabel: label(older),
        newLabel: label(newer),
        serviceLabel: ROW_HEADER_LABELS[newDetail.sheet.serviceType],
        currency: newDetail.sheet.currency,
      });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  const list = versions.data ?? [];
  const pickedVersions = list.filter((v) => picked.includes(v.sheetId));

  return (
    <>
      <Sheet open={p.open} onOpenChange={p.onOpenChange}>
        <SheetContent size="drawer" className="gap-0">
          <SheetHeader className="border-b border-rule">
            <SheetTitle className="font-serif text-section">Lịch sử phiên bản</SheetTitle>
            <SheetDescription>{p.supplierName} · chọn 2 phiên bản để so sánh</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {versions.isLoading && <Skeleton className="h-40 w-full" />}
            {versions.data && list.length === 0 && (
              <p className="py-10 text-center text-caption text-ink-3">NCC này chưa có bảng giá nào.</p>
            )}
            <ol className="divide-y divide-rule rounded-md border border-rule bg-sheet">
              {list.map((v, i) => (
                <VersionRow
                  key={v.sheetId}
                  version={v}
                  current={v.sheetId === p.currentSheetId}
                  checked={picked.includes(v.sheetId)}
                  disabled={!picked.includes(v.sheetId) && picked.length >= 2}
                  onCheck={(on) =>
                    setPicked((s) => (on ? [...s, v.sheetId] : s.filter((x) => x !== v.sheetId)))
                  }
                  onOpen={p.onOpenSheet ? () => p.onOpenSheet?.(v.sheetId) : undefined}
                  onComparePrevious={list[i + 1] ? () => void runCompare(list[i + 1], v) : undefined}
                />
              ))}
            </ol>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-rule-strong p-4">
            <span className="text-caption text-ink-3">Đã chọn {picked.length}/2</span>
            <Button
              variant="outline"
              disabled={pickedVersions.length !== 2}
              onClick={() => void runCompare(pickedVersions[0], pickedVersions[1])}
            >
              <GitCompare aria-hidden />
              So sánh
            </Button>
          </div>
        </SheetContent>
      </Sheet>
      {compare && (
        <DiffDialog
          open
          onOpenChange={(o) => !o && setCompare(null)}
          readOnly
          title={compare.title}
          subtitle={`${compare.rows.length} ô`}
          rows={compare.rows}
          currency={compare.currency}
          serviceLabel={compare.serviceLabel}
          oldLabel={compare.oldLabel}
          newLabel={compare.newLabel}
        />
      )}
    </>
  );
}
