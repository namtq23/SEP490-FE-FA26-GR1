import { useEffect, useRef, useState } from 'react';
import { useBlocker } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { MoneyInput } from '@/components/common/MoneyInput';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { FileUploadField } from '@/components/common/FileUploadField';
import { FilePreview } from '@/components/common/FilePreview';
import { CLOUDINARY_FOLDERS } from '@/lib/cloudinary';
import { today } from '@/lib/clock';
import type { AttractionTicket } from '@/features/suppliers/services/service-item.types';
import type { DirectTicketPrice, DirectTicketPriceInput } from '../../services/attraction-prices.api';
import type { SheetFile } from '../../services/price-sheet.types';
import { toSheetFile } from '../../services/price-sheet.mapper';
import { joinPriceSource, splitPriceSource } from '../../utils/attraction-price-source';
import { useContracts } from '@/features/suppliers/hooks/use-suppliers';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { AttractionContextFields } from './AttractionContextFields';
import { AttractionRulesPane } from './AttractionRulesPane';
import {
  ANNUAL,
  NO_CONTRACT,
  LEGACY_PERIOD,
  attractionPeriod,
  selectionForPrice,
  contractPeriodError,
  type AttractionEntrySelection,
} from '../../utils/attraction-entry-context';

interface Props {
  supplierId: string;
  tickets: AttractionTicket[];
  previous?: DirectTicketPrice;
  saving: boolean;
  onSave: (input: DirectTicketPriceInput) => void;
  onClose: () => void;
  initialSelection?: AttractionEntrySelection;
}
export function AttractionPriceForm(p: Props) {
  const source = splitPriceSource(p.previous?.conditions ?? null);
  const [ticket, setTicket] = useState(String(p.previous?.ticketTypeId ?? p.tickets[0]?.id ?? ''));
  const [amount, setAmount] = useState<number | null>(p.previous?.netPrice ?? null);
  const contracts = useContracts(p.supplierId),
    seasons = useSeasons();
  const [selection, setSelection] = useState<AttractionEntrySelection>(() =>
    p.previous
      ? selectionForPrice(p.previous)
      : (p.initialSelection ?? { contractId: NO_CONTRACT, seasonId: ANNUAL, year: today().slice(0, 4) }),
  );
  const period = attractionPeriod(
    selection,
    seasons.data ?? [],
    p.previous ? { from: p.previous.validFrom, to: p.previous.validTo } : undefined,
  );
  const contract = contracts.data?.find(
    (c) => c.id === selection.contractId && c.supplierId === p.supplierId,
  );
  const contextError = contractPeriodError(contract, selection, period);
  const contextReady =
    !contracts.isLoading &&
    !seasons.isLoading &&
    !contracts.isError &&
    !seasons.isError &&
    !contextError &&
    !!period;
  const [note, setNote] = useState(source.note);
  const [paid, setPaid] = useState(p.previous?.focPaidQuantity?.toString() ?? '');
  const [free, setFree] = useState(p.previous?.focFreeQuantity?.toString() ?? '');
  const [file, setFile] = useState<SheetFile | null>(toSheetFile(source.url ?? null) ?? null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dirty, setDirty] = useState(false);
  const proceeding = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      (dirty || uploading || p.saving) &&
      (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search),
  );
  useEffect(() => {
    const protect = (event: BeforeUnloadEvent) => {
      if (dirty || uploading || p.saving) event.preventDefault();
    };
    window.addEventListener('beforeunload', protect);
    return () => window.removeEventListener('beforeunload', protect);
  }, [dirty, uploading, p.saving]);
  const close = () => {
    if (!dirty || window.confirm('Bỏ các thông tin giá chưa lưu?')) p.onClose();
  };
  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 rounded-xl border border-rule bg-sheet p-4 shadow-card xl:grid-cols-2">
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) =>
          !open && !proceeding.current && blocker.state === 'blocked' && blocker.reset()
        }
        title="Rời màn nhập giá vé?"
        description={
          p.saving || uploading
            ? 'Đang lưu hoặc tải tài liệu. Hãy ở lại để chờ thao tác hoàn tất.'
            : 'Thay đổi giá vé chưa được lưu. Rời trang sẽ bỏ các thông tin vừa nhập.'
        }
        confirmLabel="Rời trang"
        cancelLabel="Ở lại"
        destructive
        onConfirm={() => {
          if (blocker.state !== 'blocked') return;
          proceeding.current = true;
          blocker.proceed();
        }}
      />
      <form
        className="grid min-w-0 grid-cols-1 content-start gap-3"
        onChange={() => setDirty(true)}
        onSubmit={(e) => {
          e.preventDefault();
          if (amount === null || !Number.isInteger(amount) || amount < 0)
            return setError('Nhập giá nguyên VND từ 0 trở lên.');
          if (!contextReady || !period) return setError(contextError ?? 'Chưa tải được hợp đồng hoặc mùa.');
          if (
            !!paid !== !!free ||
            (paid && (!Number.isInteger(+paid) || !Number.isInteger(+free) || +paid < 1 || +free < 1))
          )
            return setError('FOC cần đủ hai số nguyên dương.');
          if (file?.url && !file.url.startsWith('https://'))
            return setError(
              'File mới chỉ là bản xem trước cục bộ. Cần cấu hình Cloudinary để lưu nguồn giá lâu dài.',
            );
          setError('');
          p.onSave({
            supplierId: +p.supplierId,
            ticketTypeId: +ticket,
            previousPriceId: p.previous?.id,
            unitPrice: amount,
            priceContractId: selection.contractId === NO_CONTRACT ? null : +selection.contractId,
            seasonId:
              selection.seasonId === ANNUAL || selection.seasonId === LEGACY_PERIOD
                ? null
                : +selection.seasonId,
            validFrom: period.from,
            validTo: period.to,
            conditions: joinPriceSource(note, file?.url),
            focPaidQuantity: paid ? +paid : null,
            focFreeQuantity: free ? +free : null,
          });
        }}
      >
        <h2 className="text-h3 font-serif">{p.previous ? 'Cập nhật giá vé' : 'Nhập giá vé'}</h2>
        <AttractionContextFields
          selection={selection}
          onChange={(v) => {
            setSelection(v);
            setDirty(true);
          }}
          contracts={(contracts.data ?? []).filter((c) => c.supplierId === p.supplierId)}
          seasons={seasons.data ?? []}
          period={period}
          disabled={p.saving || uploading || contracts.isLoading || seasons.isLoading}
          allowSavedPeriod={!!p.previous && selectionForPrice(p.previous).seasonId === LEGACY_PERIOD}
        />
        {contextError && (
          <p role="alert" className="text-caption text-danger">
            {contextError}
          </p>
        )}
        {(contracts.isError || seasons.isError) && (
          <p role="alert" className="text-caption text-danger">
            Chưa tải được hợp đồng hoặc mùa.{' '}
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                void contracts.refetch();
                void seasons.refetch();
              }}
            >
              Thử lại
            </Button>
          </p>
        )}
        <label className="grid gap-1 text-table">
          Loại vé
          <select
            className="h-10 w-full min-w-0 rounded-md border border-rule bg-sheet px-3"
            aria-label="Loại vé"
            disabled={!!p.previous || p.saving || uploading}
            value={ticket}
            onChange={(e) => setTicket(e.target.value)}
            required
          >
            {p.tickets.map((t) => (
              <option key={t.id} value={t.id}>
                {t.venue} - {t.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-table">
          Giá vé áp dụng (VND/vé)
          <MoneyInput
            aria-label="Giá vé áp dụng"
            currency="VND"
            value={amount}
            onChange={(v) => {
              setAmount(v);
              setDirty(true);
            }}
            disabled={p.saving}
            required
          />
        </label>
        <p className="text-caption text-ink-3">
          Nhập giá công khai hoặc giá mua trực tiếp BBK sử dụng. Giá 0 là vé miễn phí; để trống là chưa nhập
          giá.
        </p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-caption">
            FOC: số vé trả tiền
            <Input
              aria-label="FOC trả tiền"
              type="number"
              min="1"
              max="32767"
              value={paid}
              onChange={(e) => setPaid(e.target.value)}
              disabled={p.saving}
            />
          </label>
          <label className="grid gap-1 text-caption">
            Số vé miễn phí
            <Input
              aria-label="FOC miễn phí"
              type="number"
              min="1"
              max="32767"
              value={free}
              onChange={(e) => setFree(e.target.value)}
              disabled={p.saving}
            />
          </label>
        </div>
        <label className="grid gap-1 text-table">
          Điều kiện / nguồn giá
          <Textarea
            aria-label="Điều kiện / nguồn giá"
            maxLength={4000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            disabled={p.saving}
            placeholder="Ví dụ: giá công khai tại quầy; trẻ em cao từ 1m đến 1,4m; combo đã gồm bữa trưa…"
          />
        </label>
        {p.previous && (
          <p className="text-caption text-ink-3">
            Lưu sẽ ngừng dùng bản giá cũ và tạo bản mới. Báo giá đã sử dụng bản cũ vẫn giữ tham chiếu lịch sử.
          </p>
        )}
        {error && (
          <p role="alert" className="text-table text-danger">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={close} disabled={p.saving || uploading}>
            Hủy
          </Button>
          <Button type="submit" disabled={p.saving || uploading || !ticket || !contextReady}>
            {p.saving ? 'Đang lưu…' : 'Lưu vào Kho giá'}
          </Button>
        </div>
      </form>
      <Tabs defaultValue="rules" className="flex min-h-[420px] min-w-0 flex-col gap-3">
        <TabsList>
          <TabsTrigger value="rules">Quy tắc giá</TabsTrigger>
          <TabsTrigger value="source">Tài liệu tham khảo</TabsTrigger>
          {(contract?.file?.url || contract?.documentUrl) && (
            <TabsTrigger value="contract">Hợp đồng</TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="rules">
          <AttractionRulesPane
            supplierId={p.supplierId}
            contractId={selection.contractId === NO_CONTRACT ? undefined : selection.contractId}
            seasonId={
              selection.seasonId === ANNUAL || selection.seasonId === LEGACY_PERIOD
                ? undefined
                : selection.seasonId
            }
            period={period}
            valid={contextReady}
          />
        </TabsContent>
        {(contract?.file?.url || contract?.documentUrl) && (
          <TabsContent value="contract" className="flex min-h-[420px] flex-1 flex-col">
            <FilePreview
              url={contract.file?.url ?? contract.documentUrl ?? undefined}
              name={contract.file?.name ?? contract.code}
              mimeType={contract.file?.mimeType}
            />
          </TabsContent>
        )}
        <TabsContent value="source" className="flex flex-1 flex-col gap-3">
          <FileUploadField
            value={file}
            onChange={(v) => {
              setFile(v);
              setDirty(true);
            }}
            folder={CLOUDINARY_FOLDERS.priceSheet}
            disabled={p.saving}
            onUploadingChange={setUploading}
            copy={{
              label: 'Bảng giá / tài liệu tham khảo (không bắt buộc)',
              dropHint: 'Tải bảng giá hoặc ảnh giá vé để đối chiếu',
              pickerLabel: 'nguồn giá vé',
            }}
          />
          <p className="text-caption text-ink-3">
            Link tài liệu được lưu cùng ghi chú của dòng giá khi bấm Lưu vào Kho giá.
          </p>
          <FilePreview
            url={file?.url}
            name={file?.name ?? 'nguon-gia'}
            mimeType={file?.mimeType}
            emptyTitle="Chưa có tài liệu tham khảo"
            emptyHint="Tải bảng giá hoặc ảnh giá vé để đối chiếu."
            className="min-h-[320px] rounded-md border border-rule"
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
