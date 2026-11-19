import { useQueryClient } from '@tanstack/react-query';
import { GitCompare } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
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

const label = (v: RateVersion) =>
  [v.contractCode && `${v.contractCode} v${v.version}`, v.addendumLabel, v.seasonName]
    .filter(Boolean)
    .join(' · ');

/** Mọi hợp đồng xuất hiện trong lịch sử, để lọc danh sách trước khi chọn 2 bản so sánh. */
const contractsOf = (list: RateVersion[]) =>
  [...new Set(list.map((v) => v.contractCode ?? ''))].filter(Boolean);

const ALL = '__all__';

/** Lịch sử phiên bản theo NCC (VersionHistory): trạng thái, hiệu lực, người duyệt; chọn 2 → So sánh (chỉ đọc). */
export function VersionHistorySheet(p: VersionHistorySheetProps) {
  const versions = useRateVersions(p.open ? p.supplierId : undefined);
  const queryClient = useQueryClient();
  const [picked, setPicked] = useState<Id[]>([]);
  const [contract, setContract] = useState(ALL);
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

  const all = useMemo(() => versions.data ?? [], [versions.data]);
  const contracts = useMemo(() => contractsOf(all), [all]);
  const list = contract === ALL ? all : all.filter((v) => v.contractCode === contract);
  // Chọn theo id nên phải tra trên toàn danh sách: đổi bộ lọc vẫn giữ được bản đã chọn ở HĐ khác.
  const pickedVersions = all.filter((v) => picked.includes(v.sheetId));
  const crossContract =
    pickedVersions.length === 2 && pickedVersions[0].contractCode !== pickedVersions[1].contractCode;
  // So 2 đợt offer trong cùng HĐ nguyên tắc — chính là cách thay cho việc tạo HĐ offer riêng.
  const crossAddendum =
    pickedVersions.length === 2 &&
    !crossContract &&
    pickedVersions[0].addendumLabel !== pickedVersions[1].addendumLabel;

  return (
    <>
      <Sheet open={p.open} onOpenChange={p.onOpenChange}>
        <SheetContent size="drawer" className="gap-0">
          <SheetHeader className="border-b border-rule">
            <SheetTitle className="font-serif text-section">Lịch sử phiên bản</SheetTitle>
            <SheetDescription>
              {p.supplierName} · chọn 2 phiên bản để so sánh (giữa 2 hợp đồng, hoặc 2 đợt offer của cùng HĐ
              nguyên tắc)
            </SheetDescription>
            {contracts.length > 1 && (
              <div className="flex items-center gap-2 pt-2">
                <label htmlFor="version-contract" className="text-caption text-ink-3">
                  Hợp đồng
                </label>
                <Select value={contract} onValueChange={setContract}>
                  <SelectTrigger id="version-contract" size="sm" className="w-56">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Tất cả hợp đồng</SelectItem>
                    {contracts.map((code) => (
                      <SelectItem key={code} value={code}>
                        {code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto p-4">
            {versions.isLoading && <Skeleton className="h-40 w-full" />}
            {versions.data && list.length === 0 && (
              <p className="py-10 text-center text-caption text-ink-3">
                {all.length === 0
                  ? 'Nhà cung cấp này chưa có bảng giá nào.'
                  : 'Hợp đồng này chưa có bảng giá nào.'}
              </p>
            )}
            <ol className="divide-y divide-rule rounded-xl border border-rule bg-sheet shadow-card">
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
            <span className="text-caption text-ink-3">
              Đã chọn {picked.length}/2
              {crossContract && ' · khác hợp đồng'}
              {crossAddendum && ' · khác đợt offer'}
            </span>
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
