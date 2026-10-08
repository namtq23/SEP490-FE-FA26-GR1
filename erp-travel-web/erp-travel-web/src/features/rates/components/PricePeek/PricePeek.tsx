import { ExternalLink, TriangleAlert } from 'lucide-react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatDateRange, formatWeekdayDate } from '@/lib/format';
import type { Id, ISODate } from '@/types/common';
import { useRuleLookup } from '@/features/rules/hooks/use-rule-lookup';
import { pickable } from '@/features/settings/utils/pickable';
import { usePricePeekData } from '../../hooks/use-price-peek';
import { PeekMatrix } from './PeekMatrix';
import { PeekContact, PeekContracts, PeekRules, PeekSection, PeekSurvey } from './PeekSections';

export interface PricePeekProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId?: Id;
  /** Mục dịch vụ tô sẵn trong ma trận. */
  serviceItemId?: Id;
  useDate: ISODate;
  /** Phân khúc tô sẵn; cũng dùng để xét quy tắc theo phân khúc. */
  segmentId?: Id;
}

/**
 * Xem nhanh NCC (CAP-20): Sheet phải, không rời trang — ma trận giá mùa áp dụng cho ngày dùng
 * (so với mùa trước), PT đơn/FOC, HĐ & hiệu lực, quy tắc sẽ áp, khảo sát, liên hệ chính.
 */
export function PricePeek({
  open,
  onOpenChange,
  supplierId,
  serviceItemId,
  useDate,
  segmentId,
}: PricePeekProps) {
  const data = usePricePeekData(open ? supplierId : undefined, useDate, segmentId);
  const lookup = useRuleLookup();
  const p = data.profile;
  const m = data.matrix;
  const segments = pickable(lookup.segments, segmentId);
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent size="drawer" className="gap-0" aria-describedby="price-peek-desc">
        <SheetHeader className="border-b border-rule px-5 pr-12">
          <SheetTitle className="font-serif text-section text-ink">
            {p ? p.supplier.name : <Skeleton className="h-5 w-64" />}
          </SheetTitle>
          <SheetDescription id="price-peek-desc" className="text-caption text-ink-3">
            {[p?.starTierName, p?.regionName, useDate && `ngày dùng ${formatWeekdayDate(useDate)}`]
              .filter(Boolean)
              .join(' · ')}
          </SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {data.isError && (
            <div className="p-5">
              <Banner variant="danger" title="Chưa tải được thông tin NCC" />
              <Button variant="outline" size="sm" className="mt-3" onClick={data.refetch}>
                Thử lại
              </Button>
            </div>
          )}
          {data.isLoading && <PeekSkeleton />}
          {!data.isLoading && !data.isError && p && (
            <>
              <PeekSection
                title="Giá NET mùa áp dụng"
                aside={
                  m && (
                    <span className="flex items-center gap-2 text-caption text-ink-3">
                      {data.seasonName(m.current.seasonId)} ·{' '}
                      {formatDateRange(m.current.validFrom, m.current.validTo)}
                      <StatusBadge entity="rate" status={m.current.validity} />
                    </span>
                  )
                }
              >
                {m ? (
                  <>
                    {m.current.validity !== 'valid' && (
                      <p className="line-flag self-start">
                        <TriangleAlert aria-hidden className="size-3" />
                        Chưa có giá còn hiệu lực vào {formatDate(useDate)} — đang hiện mùa gần nhất
                      </p>
                    )}
                    <PeekMatrix
                      matrix={m}
                      segments={segments}
                      serviceType={p.supplier.type}
                      focusItemId={serviceItemId}
                      focusSegmentId={segmentId}
                      previousSeasonName={m.previous ? data.seasonName(m.previous.seasonId) : undefined}
                    />
                    <p className="text-caption text-ink-3">
                      {m.previous
                        ? `▲▼ so với ${data.seasonName(m.previous.seasonId)} (${formatDateRange(m.previous.validFrom, m.previous.validTo)}) · `
                        : 'Chưa có mùa trước để so · '}
                      HĐ {m.current.contractCode} · v{m.current.sheetVersion} · đơn vị{' '}
                      {m.current.entries[0].currency}
                    </p>
                  </>
                ) : (
                  <p className="text-caption text-ink-3">NCC chưa có bảng giá đã duyệt trong Kho giá.</p>
                )}
              </PeekSection>
              <PeekSection title="Hợp đồng & hiệu lực">
                <PeekContracts profile={p} currentCode={m?.current.contractCode} />
              </PeekSection>
              <PeekSection title={`Quy tắc sẽ áp vào ${formatDate(useDate)}`}>
                {data.rules ? (
                  <PeekRules rules={data.rules} name={lookup.name} useDate={useDate} />
                ) : (
                  <Skeleton className="h-8 w-full" />
                )}
              </PeekSection>
              <PeekSection title="Khảo sát gần nhất">
                <PeekSurvey profile={p} />
              </PeekSection>
              <PeekSection title="Liên hệ chính">
                <PeekContact profile={p} />
              </PeekSection>
            </>
          )}
        </div>
        {supplierId && (
          <div className="flex items-center justify-between gap-3 border-t border-rule-strong bg-sheet px-5 py-3">
            <span className="text-caption text-ink-3">Xem nhanh — không rời Kho giá</span>
            <Button asChild variant="outline" size="sm">
              <Link to={`/suppliers/${supplierId}`}>
                Mở trang NCC
                <ExternalLink aria-hidden />
              </Link>
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

function PeekSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-5" aria-busy="true" aria-label="Đang tải">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-40 w-full" />
      <Skeleton className="h-4 w-40" />
      <Skeleton className="h-16 w-full" />
    </div>
  );
}
