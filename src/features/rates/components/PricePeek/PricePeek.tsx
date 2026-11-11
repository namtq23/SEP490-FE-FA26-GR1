import { ExternalLink, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate, formatDateRange, formatWeekdayDate } from '@/lib/format';
import type { Id, ISODate } from '@/types/common';
import { useRuleLookup } from '@/features/rules/hooks/use-rule-lookup';
import { PriceListTable, type PriceRowView } from '@/features/price-sheets/components/shared/PriceListTable';
import { PriceTabs } from '@/features/price-sheets/components/shared/PriceTabs';
import { useSupplierPrices } from '@/features/price-sheets/hooks/use-supplier-prices';
import type { SupplierPrice } from '@/features/price-sheets/services/supplier-prices.api';
import { priceStatus } from '@/features/price-sheets/utils/price-status';
import { pickable } from '@/features/settings/utils/pickable';
import { USE_MOCK } from '@/lib/config';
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
 * Xem nhanh NCC (CAP-20): Sheet phải, không rời trang, chia tab Giá hiện hành · Lịch sử giá · Hợp đồng &
 * quy tắc · Liên hệ. Giá hiện hành là ma trận mùa áp dụng cho ngày dùng (so với mùa trước, PT đơn/FOC);
 * lịch sử giá liệt kê giá đang dùng và các lần thay giá trước đó.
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
  const history = useSupplierPrices(open ? supplierId : undefined);
  const [tab, setTab] = useState('price');
  // Mở khung cho NCC khác thì quay về tab giá hiện hành.
  useEffect(() => {
    if (open) setTab('price');
  }, [open, supplierId]);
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
            <div className="pt-3">
              <PriceTabs
                label="Thông tin nhà cung cấp"
                value={tab}
                onValueChange={setTab}
                listClassName="px-5"
                tabs={[
                  {
                    value: 'price',
                    label: 'Giá hiện hành',
                    content: (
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
                    ),
                  },
                  {
                    value: 'history',
                    label: 'Lịch sử giá',
                    count: history.data?.length,
                    content: <PeekPriceHistory query={history} />,
                  },
                  {
                    value: 'rules',
                    label: 'Hợp đồng & quy tắc',
                    content: (
                      <>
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
                      </>
                    ),
                  },
                  {
                    value: 'contact',
                    label: 'Liên hệ',
                    content: (
                      <>
                        <PeekSection title="Liên hệ chính">
                          <PeekContact profile={p} />
                        </PeekSection>
                        <PeekSection title="Khảo sát gần nhất">
                          <PeekSurvey profile={p} />
                        </PeekSection>
                      </>
                    ),
                  },
                ]}
              />
            </div>
          )}
        </div>
        {supplierId && (
          <div className="flex items-center justify-between gap-3 border-t border-rule-strong bg-sheet px-5 py-3">
            <span className="text-caption text-ink-3">Xem nhanh — không rời Kho giá</span>
            <Button asChild variant="outline" size="sm">
              <Link to={`/suppliers/${supplierId}?tab=prices`}>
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

const toHistoryRow = (p: SupplierPrice): PriceRowView => ({
  id: p.id,
  name: p.serviceName ?? 'Dịch vụ',
  net: p.netPrice ?? p.unitPrice,
  currency: p.currencyCode,
  unitLabel: p.pricingUnit === 'GROUP' ? 'theo đoàn' : p.pricingUnit === 'PERSON' ? 'theo người' : null,
  seasonLabel: p.seasonName ?? 'Quanh năm',
  from: p.validFrom,
  to: p.validTo,
  contractLabel: p.contractNumber,
  status: priceStatus(p),
});

/** Giá đang dùng và giá đã thay thế/ngừng dùng của NCC, gọn trong khung xem nhanh (không rời Kho giá). */
function PeekPriceHistory({ query }: { query: ReturnType<typeof useSupplierPrices> }) {
  if (USE_MOCK)
    return <p className="px-5 py-4 text-caption text-ink-3">Lịch sử giá chỉ có khi dùng dữ liệu API thật.</p>;
  if (query.isError)
    return (
      <div className="flex flex-col items-start gap-2 px-5 py-4">
        <Banner variant="danger" title="Chưa tải được lịch sử giá" />
        <Button variant="outline" size="sm" onClick={() => void query.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  if (query.isLoading || !query.data) return <Skeleton className="m-5 h-24 w-auto" />;
  const active = query.data.filter((p) => p.isActive).map(toHistoryRow);
  const inactive = query.data.filter((p) => !p.isActive).map(toHistoryRow);
  return (
    <div className="flex flex-col gap-4 px-5 py-4">
      <section className="grid gap-2">
        <h3 className="text-table font-semibold">Giá đang dùng ({active.length})</h3>
        <PriceListTable caption="Giá đang dùng" rows={active} emptyText="Chưa có giá đang dùng." />
      </section>
      <section className="grid gap-2">
        <h3 className="text-table font-semibold">Lịch sử giá đã ngừng dùng ({inactive.length})</h3>
        <PriceListTable
          caption="Lịch sử giá đã ngừng dùng"
          rows={inactive}
          emptyText="Chưa có giá nào bị thay thế hoặc ngừng dùng."
        />
      </section>
    </div>
  );
}
