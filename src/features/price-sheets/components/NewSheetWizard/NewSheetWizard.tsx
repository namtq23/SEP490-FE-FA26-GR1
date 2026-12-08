import { ChevronRight, FileSpreadsheet, Lock } from 'lucide-react';
import { EmptyState } from '@/components/common/EmptyState';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDateRange } from '@/lib/format';
import { SERVICE_TYPE_LABELS } from '@/lib/labels';
import { CompareSheetsTab } from './CompareSheetsTab';
import { StepPicker } from './StepPicker';
import { useNewSheet } from './use-new-sheet';
import { SheetFilePane } from '../ContractPdfPanel/SheetFilePane';
import { Navigate } from 'react-router';
import { AttractionPriceSetup } from '../AttractionPrices/AttractionPriceSetup';

/** "Tạo bảng giá": bước 1–3 là Combobox tuần tự trên thanh tiến độ; đủ 3 bước → tạo nháp, mở Trình nhập. */
export function NewSheetWizard() {
  const w = useNewSheet();
  const supplierRow = w.supplierOptions.find((s) => s.supplier.id === w.supplierId);
  const itemCount = w.supplier?.items.filter((i) => i.active).length ?? 0;
  // NCC visa nhập giá trực tiếp (USD), không qua bảng nháp theo hợp đồng/mùa.
  if (w.supplier?.supplier.type === 'visa')
    return <Navigate to={`/price-sheets/visa/${w.supplier.supplier.id}`} replace />;
  if (w.supplier?.supplier.type === 'attraction')
    return (
      <AttractionPriceSetup
        key={w.supplier.supplier.id}
        supplierId={w.supplier.supplier.id}
        supplierName={w.supplier.supplier.name}
        suppliers={w.supplierOptions.map((s) => ({ id: s.supplier.id, name: s.supplier.name }))}
        onSupplierChange={w.selectSupplier}
      />
    );

  return (
    <div className="flex flex-col gap-4">
      <PageHeader
        title="Tạo bảng giá"
        description="Chọn nhà cung cấp, hợp đồng và mùa — bảng nháp mở ngay trong Trình nhập."
      />
      <nav
        aria-label="Tiến độ bảng giá"
        className="flex flex-wrap items-center gap-2 border-y border-rule bg-sheet-2 px-3 py-2 text-table"
      >
        {w.loading ? (
          <Skeleton className="h-8 w-80" />
        ) : (
          <StepPicker
            step={1}
            disabled={w.uploading || w.creating}
            name="Nhà cung cấp"
            placeholder="Chọn nhà cung cấp"
            searchPlaceholder="Tìm nhà cung cấp theo tên hoặc mã"
            emptyText="Không có nhà cung cấp nào bạn được nhập giá."
            value={w.supplierId}
            valueLabel={supplierRow?.supplier.name ?? w.supplier?.supplier.name}
            options={w.supplierOptions.map((s) => ({
              value: s.supplier.id,
              label: s.supplier.name,
              hint: <span className="text-caption text-ink-3">{SERVICE_TYPE_LABELS[s.supplier.type]}</span>,
            }))}
            onSelect={w.selectSupplier}
          />
        )}
        <ChevronRight aria-hidden className="size-3.5 text-ink-3" />
        <StepPicker
          step={2}
          name="HĐ"
          placeholder="Chọn hợp đồng"
          searchPlaceholder="Tìm số HĐ"
          emptyText="Nhà cung cấp chưa có hợp đồng — thêm HĐ ở hồ sơ nhà cung cấp."
          disabled={!w.supplierId || w.uploading || w.creating}
          value={w.contract?.id}
          valueLabel={<span className="font-mono">{w.contract?.code}</span>}
          options={w.contractOptions.map((o) => ({
            value: o.contract.id,
            label: `${o.contract.code} · ${formatDateRange(o.contract.validFrom, o.contract.validTo)}`,
            disabled: o.disabled,
            hint: (
              <StatusBadge
                entity="contract"
                status={o.contract.status}
                suffix={o.hint ? `· ${o.hint}` : undefined}
              />
            ),
          }))}
          onSelect={w.selectContract}
        />
        {w.needsAddendum && (
          <>
            <ChevronRight aria-hidden className="size-3.5 text-ink-3" />
            <StepPicker
              step={3}
              name="Phụ lục"
              placeholder="Chọn đợt offer"
              searchPlaceholder="Tìm số phụ lục"
              emptyText="HĐ nguyên tắc chưa có phụ lục offer — thêm ở hồ sơ nhà cung cấp."
              disabled={!w.contract || w.uploading || w.creating}
              value={w.addendum?.id}
              valueLabel={
                <span>
                  {w.addendum?.number} <span className="text-ink-3">v{w.addendum?.version}</span>
                </span>
              }
              options={w.addendumOptions.map((o) => ({
                value: o.addendum.id,
                label: `${o.addendum.number} · v${o.addendum.version} · ${formatDateRange(o.addendum.validFrom, o.addendum.validTo)}`,
                disabled: o.disabled,
                hint: o.hint ? <span className="text-caption text-ink-3">{o.hint}</span> : undefined,
              }))}
              onSelect={w.selectAddendum}
            />
          </>
        )}
        <ChevronRight aria-hidden className="size-3.5 text-ink-3" />
        <StepPicker
          step={w.needsAddendum ? 4 : 3}
          name="Mùa"
          placeholder="Chọn mùa"
          searchPlaceholder="Tìm mùa"
          emptyText="Chưa có mùa nào trong khoảng hiệu lực."
          disabled={!w.contract || (w.needsAddendum && !w.addendum) || w.uploading || w.creating}
          value={w.seasonOption?.season.id}
          valueLabel={w.seasonOption?.season.name}
          options={w.seasonOptions.map((o) => ({
            value: o.season.id,
            label: `${o.season.name} · ${formatDateRange(o.season.startDate, o.season.endDate)}`,
            disabled: o.disabled,
            hint: o.existingSheetId ? (
              <Badge variant="info">Đã có bảng · Mở bảng đã có</Badge>
            ) : o.reason ? (
              <span className="text-caption text-ink-3">{o.reason}</span>
            ) : undefined,
          }))}
          onSelect={w.selectSeason}
        />
        <ChevronRight aria-hidden className="size-3.5 text-ink-3" />
        <span className="text-ink-3">Nhập giá 0/{itemCount * w.segmentCount || '—'}</span>
        <ChevronRight aria-hidden className="size-3.5 text-ink-3" />
        <span className="inline-flex items-center gap-1.5 text-ink-3">
          <Lock aria-hidden className="size-3.5" />
          Gửi duyệt
        </span>
      </nav>
      {w.supplierId ? (
        <Tabs defaultValue="create">
          <TabsList variant="line">
            <TabsTrigger value="create">Tạo bảng giá</TabsTrigger>
            {/* So sánh với bảng giá khác cùng NCC (mùa/đợt chào giá khác) ngay khi đang tạo bảng mới. */}
            <TabsTrigger value="compare">So sánh bảng giá</TabsTrigger>
          </TabsList>
          <TabsContent value="create" className="flex flex-col gap-4">
            {w.ready && (
              <div className="grid gap-4 rounded-xl border border-rule bg-sheet pb-4 shadow-card md:grid-cols-2">
                <SheetFilePane
                  kind="contract"
                  file={w.contractFile === undefined ? w.contract?.file : (w.contractFile ?? undefined)}
                  editable={!w.creating}
                  saving={w.creating}
                  onSave={w.setContractFile}
                  onUploadingChange={w.setUploadingContract}
                  uploadOnly
                />
                <SheetFilePane
                  file={w.file ?? undefined}
                  editable={!w.creating}
                  saving={w.creating}
                  onSave={w.setFile}
                  onUploadingChange={w.setUploadingSheet}
                  uploadOnly
                />
                <p className="px-3 text-caption text-ink-3 md:col-span-2">
                  Hai tài liệu độc lập, có thể bổ sung sau trong màn nhập giá. File hợp đồng dùng chung cho các
                  bảng giá cùng hồ sơ.
                </p>
              </div>
            )}
            {w.ready && w.supplier && w.contract && w.seasonOption ? (
              <EmptyState
                icon={FileSpreadsheet}
                title={`${w.supplier.supplier.name} · ${w.contract.code}${w.addendum ? ` · ${w.addendum.number} v${w.addendum.version}` : ''} · ${w.seasonOption.season.name}`}
                description={`${itemCount} mục dịch vụ × ${w.segmentCount} phân khúc = ${itemCount * w.segmentCount} ô. Có thể sao chép từ mùa khác hoặc nhập Excel sau khi tạo.`}
                action={
                  <Button onClick={w.startCreate} disabled={w.creating || w.uploading}>
                    Tạo bảng nháp và nhập giá
                  </Button>
                }
              />
            ) : (
              <EmptyState
                icon={FileSpreadsheet}
                title={
                  w.needsAddendum
                    ? 'Chọn hợp đồng, phụ lục offer và mùa để bắt đầu'
                    : 'Chọn hợp đồng và mùa để bắt đầu'
                }
                description={
                  w.needsAddendum && !w.addendum
                    ? 'HĐ nguyên tắc chốt giá theo từng đợt nhà cung cấp chào giá — chọn phụ lục offer để nhập giá cho đợt đó.'
                    : w.contract && w.suggestedSeason
                      ? `Gợi ý: ${w.suggestedSeason.season.name} chưa có bảng giá cho HĐ ${w.contract.code}.`
                      : 'HĐ Hết hạn không chọn được.'
                }
              />
            )}
          </TabsContent>
          <TabsContent value="compare">
            <CompareSheetsTab sheets={w.compareSheets} supplierName={w.supplier?.supplier.name} />
          </TabsContent>
        </Tabs>
      ) : (
        <EmptyState
          icon={FileSpreadsheet}
          title="Chọn nhà cung cấp để bắt đầu"
          description="Nhà cung cấp chỉ gồm loại dịch vụ thuộc bộ phận của bạn."
        />
      )}
    </div>
  );
}
