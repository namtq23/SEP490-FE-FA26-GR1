import { FileText, Minimize2, Plus, Scale } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { Id } from '@/types/common';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type { ServiceItem } from '@/features/suppliers/services/service-item.types';
import type { ContractView } from '@/features/suppliers/services/supplier-view.types';
import type { PdfPanelState } from '../../hooks/use-pdf-panel';
import type { PriceCell, SheetFile } from '../../services/price-sheet.types';
import { availablePanelTab, defaultPanelTab, type PanelTab } from './panel-tab';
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
  contractFile?: { saving: boolean; onSave: (file: SheetFile | null) => void };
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
  const contractFile = p.contract.file?.url
    ? p.contract.file
    : p.contract.documentUrl
      ? {
          name: 'hop-dong.pdf',
          url: p.contract.documentUrl,
          mimeType: 'application/pdf' as const,
          sizeBytes: 0,
          pages: 1,
        }
      : undefined;
  const hasContract = !!contractFile?.url;
  const hasSheet = !!p.sheetFile.file?.url;
  const [ownTab, setOwnTab] = useState<PanelTab>(defaultPanelTab(hasSheet, hasContract));
  const tab = availablePanelTab(p.tab ?? ownTab, hasSheet, hasContract);
  const setTab = p.onTabChange ?? setOwnTab;
  const contractPane = {
    file: contractFile,
    editable: p.sheetFile.editable && !!p.contractFile,
    saving: p.contractFile?.saving ?? false,
    onSave: p.contractFile?.onSave ?? (() => {}),
  };
  const title =
    tab === 'rules'
      ? 'Quy tắc giá áp dụng'
      : tab === 'history'
        ? 'Lịch sử bảng giá'
        : tab === 'documents'
          ? 'Tài liệu nhà cung cấp'
          : tab === 'contract'
            ? contractFile?.name
            : p.sheetFile.file?.name;
  return (
    <PanelFrame panel={p.panel} collapsedLabel="Tài liệu giá">
      <Tabs value={tab} onValueChange={(v) => setTab(v as PanelTab)} className="min-h-0 flex-1 gap-0">
        <div className="flex h-11 shrink-0 items-center gap-2 border-b border-rule bg-sheet px-3">
          {tab === 'rules' ? (
            <Scale aria-hidden className="size-4 shrink-0 text-gold" />
          ) : (
            <FileText aria-hidden className="size-4 shrink-0 text-gold" />
          )}
          <span className="min-w-0 truncate font-mono text-mono text-ink">{title}</span>
          <div className="ml-auto flex shrink-0 items-center">
            {p.sheetFile.editable && (
              <Button variant="ghost" size="sm" onClick={() => setTab('documents')}>
                <Plus /> Thêm tài liệu
              </Button>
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
          {hasContract && (
            <TabsTrigger value="contract" className="flex-none">
              Hợp đồng
            </TabsTrigger>
          )}
          {hasSheet && (
            <TabsTrigger value="sheet-file" className="flex-none">
              Bảng giá NCC
            </TabsTrigger>
          )}
          {(tab === 'documents' || (!hasContract && !hasSheet)) && (
            <TabsTrigger value="documents" className="flex-none">
              Tài liệu
            </TabsTrigger>
          )}
          <TabsTrigger value="history" className="flex-none">
            Lịch sử
          </TabsTrigger>
          {p.rules && (
            <TabsTrigger value="rules" className="flex-none">
              Quy tắc{p.rules.count !== undefined && ` (${p.rules.count})`}
            </TabsTrigger>
          )}
        </TabsList>
        {hasContract && (
          <TabsContent value="contract" className="flex min-h-0 flex-1 flex-col">
            <SheetFilePane {...contractPane} kind="contract" />
          </TabsContent>
        )}
        {hasSheet && (
          <TabsContent value="sheet-file" className="flex min-h-0 flex-1 flex-col">
            <SheetFilePane {...p.sheetFile} />
          </TabsContent>
        )}
        <TabsContent value="documents" className="min-h-0 overflow-y-auto pb-4">
          <p className="px-3 pt-3 text-caption text-ink-3">
            Có thể đính kèm hợp đồng, bảng giá NCC hoặc cả hai. Hợp đồng dùng chung cho các bảng giá thuộc
            cùng hồ sơ; bảng giá NCC lưu riêng theo mùa và phiên bản.
          </p>
          {p.sheetFile.editable ? (
            <>
              <SheetFilePane {...contractPane} kind="contract" uploadOnly />
              <SheetFilePane {...p.sheetFile} uploadOnly />
            </>
          ) : (
            <p className="p-3 text-table text-ink-3">Chưa có tài liệu đính kèm.</p>
          )}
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
