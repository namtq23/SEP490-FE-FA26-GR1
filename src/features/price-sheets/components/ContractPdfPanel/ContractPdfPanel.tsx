import { ChevronLeft, ChevronRight, FileText, Minimize2, Scale } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Id } from '@/types/common';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { PdfPanelState } from '../../hooks/use-pdf-panel';
import type { PriceCell, SheetFile } from '../../services/price-sheet.types';
import { netPrice } from '../../utils/cell-price';
import { ContractPageMock } from './ContractPageMock';
import { defaultPanelTab, type PanelTab } from './panel-tab';
import { PanelFrame } from './PanelFrame';
import { SheetFilePane } from './SheetFilePane';

interface ContractPdfPanelProps {
  panel: PdfPanelState;
  contract: ContractView;
  supplierName: string;
  season: Season;
  items: ServiceItem[];
  segments: MarketSegment[];
  cellAt: (serviceItemId: Id, segmentId: Id) => PriceCell | undefined;
  activeRow?: number;
  /** Tab "Lịch sử" (ActivityLog). */
  history: ReactNode;
  /** Tab "Quy tắc" (quy tắc giá áp cho bảng giá); không truyền = ẩn tab (không có quyền xem). */
  rules?: { count?: number; content: ReactNode };
  /** Tab đang mở — truyền vào để nút "Quy tắc" trên thanh công cụ mở thẳng tab này; bỏ trống = tự giữ. */
  tab?: PanelTab;
  onTabChange?: (tab: PanelTab) => void;
  /** Tab "Bảng giá NCC gửi": file đã gắn + thao tác gắn/bỏ. */
  sheetFile: {
    file?: SheetFile;
    editable: boolean;
    saving: boolean;
    onSave: (file: SheetFile | null) => void;
  };
}

/**
 * Khung tài liệu bên phải ma trận: tab Hợp đồng (bản scan HĐ) / Bảng giá NCC gửi / Lịch sử / Quy tắc,
 * tên file · trang x/y ở đầu khung, thu gọn Alt+P. Mặc định mở tab bảng giá khi đã có file NCC gửi về.
 */
export function ContractPdfPanel(p: ContractPdfPanelProps) {
  const pages = p.contract.file?.pages ?? 1;
  const pricePage = Math.min(3, pages);
  const [page, setPage] = useState(pricePage);
  const [ownTab, setOwnTab] = useState<PanelTab>(defaultPanelTab(!!p.sheetFile.file));
  const tab = p.tab ?? ownTab;
  const setTab = p.onTabChange ?? setOwnTab;
  const type = p.items[0]?.type ?? 'hotel';
  const segs = p.segments.slice(0, 2);
  const extra = type === 'hotel' ? 'PT đơn' : type === 'vehicle' ? 'Km phát sinh' : null;
  const rows = p.items.map((item) => {
    const values = segs.map((s) => netPrice(p.cellAt(item.id, s.id)));
    const first = segs[0] ? p.cellAt(item.id, segs[0].id) : undefined;
    if (extra) values.push((type === 'hotel' ? first?.singleSupplement : first?.extraKmPrice) ?? null);
    return { id: item.id, label: item.name, values };
  });

  return (
    <PanelFrame panel={p.panel} collapsedLabel="Tài liệu giá">
      <Tabs value={tab} onValueChange={(v) => setTab(v as PanelTab)} className="min-h-0 flex-1 gap-0">
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-rule bg-sheet px-3">
          {tab === 'rules' ? (
            <Scale aria-hidden className="size-4 shrink-0 text-gold" />
          ) : (
            <FileText aria-hidden className="size-4 shrink-0 text-gold" />
          )}
          <span className="min-w-0 truncate font-mono text-mono text-ink">
            {tab === 'rules'
              ? 'Quy tắc giá áp dụng'
              : tab === 'sheet-file'
                ? (p.sheetFile.file?.name ?? 'Chưa gắn file bảng giá')
                : (p.contract.file?.name ?? `${p.contract.code}.pdf`)}
          </span>
          {tab === 'contract' && (
            <span className="shrink-0 text-caption text-ink-3">
              · trang {page}/{pages}
            </span>
          )}
          <div className="ml-auto flex items-center">
            {tab === 'contract' && (
              <>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Trang trước"
                  disabled={page <= 1}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeft />
                </Button>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Trang sau"
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRight />
                </Button>
              </>
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Thu gọn khung tài liệu (Alt+P)"
              onClick={p.panel.toggle}
            >
              <Minimize2 />
            </Button>
          </div>
        </div>
        <TabsList
          variant="line"
          className="h-9 w-full shrink-0 justify-start overflow-x-auto overflow-y-hidden rounded-none border-b border-rule bg-sheet px-2"
        >
          <TabsTrigger value="contract" className="flex-none">
            Hợp đồng
          </TabsTrigger>
          <TabsTrigger value="sheet-file" className="flex-none">
            Bảng giá nhà cung cấp gửi
          </TabsTrigger>
          <TabsTrigger value="history" className="flex-none">
            Lịch sử
          </TabsTrigger>
          {p.rules && (
            <TabsTrigger value="rules" className="flex-none">
              Quy tắc{p.rules.count !== undefined && ` (${p.rules.count})`}
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="contract" className="min-h-0 overflow-y-auto p-4">
          <ContractPageMock
            code={p.contract.code}
            supplierName={p.supplierName}
            serviceType={type}
            season={p.season}
            page={page}
            pages={pages}
            pricePage={pricePage}
            columns={[...segs.map((s) => s.name), ...(extra ? [extra] : [])]}
            rows={rows}
            currency={p.cellAt(p.items[0]?.id ?? '', segs[0]?.id ?? '')?.currency ?? 'VND'}
            highlightRow={p.activeRow}
          />
        </TabsContent>
        <TabsContent value="sheet-file" className="flex min-h-0 flex-1 flex-col">
          <SheetFilePane {...p.sheetFile} />
        </TabsContent>
        <TabsContent value="history" className="min-h-0 overflow-y-auto p-3">
          {p.history}
        </TabsContent>
        {p.rules && (
          <TabsContent value="rules" className="min-h-0 overflow-y-auto p-3">
            {p.rules.content}
          </TabsContent>
        )}
      </Tabs>
    </PanelFrame>
  );
}
