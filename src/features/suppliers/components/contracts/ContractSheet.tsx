import { zodResolver } from '@hookform/resolvers/zod';
import { Download, ExternalLink, FileText, PanelRightClose, PanelRightOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Banner } from '@/components/common/Banner';
import { DatePicker } from '@/components/common/DatePicker';
import { EditSheet } from '@/components/common/EditSheet';
import { errorAt, fieldA11y, FormField, useResetOnOpen } from '@/components/common/Form';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { downloadContractPdf } from '@/lib/cloudinary';
import { today } from '@/lib/clock';
import { isMock } from '@/lib/config';
import { cn } from '@/lib/utils';
import { useContract, useSaveContract } from '../../hooks/use-suppliers';
import { CONTRACT_KIND_LABELS } from '../../services/contract.types';
import type { ContractView } from '../../services/supplier-view.types';
import {
  CONTRACT_KINDS,
  contractSchema,
  toContractInput,
  toContractValues,
  type ContractFormValues,
} from '../../utils/contract-schema';
import { contractDaysLeft, contractStatus } from '../../utils/contract-status';
import { ContractFileField } from './ContractFileField';

/** API thật chưa lưu loại HĐ / đàm phán / ghi chú (BE-PRC-27); Số HĐ, hiệu lực và documentUrl (Cloudinary) đã hỗ trợ đầy đủ. */
const API_LIMITED = !isMock('suppliers');

interface ContractSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  supplierId: string;
  supplierName: string;
  contract?: ContractView;
  initialShowPdf?: boolean;
}

/** Form HĐ giá: hỗ trợ thêm/chỉnh sửa thông tin bên trái, xem và tải PDF trên sidebar bên phải. */
export function ContractSheet({
  open,
  onOpenChange,
  supplierId,
  supplierName,
  contract,
  initialShowPdf = false,
}: ContractSheetProps) {
  const save = useSaveContract();
  const detail = useContract(open ? contract?.id : undefined);
  const current = detail.data ?? contract;
  const initial = toContractValues(current);

  const [showPdfSidebar, setShowPdfSidebar] = useState(false);

  const form = useForm<ContractFormValues>({
    resolver: zodResolver(contractSchema),
    mode: 'onTouched',
    defaultValues: initial,
  });

  useResetOnOpen(form, open, initial, `${contract?.id ?? 'new'}:${detail.data ? 'detail' : 'row'}`);

  const { register, control, formState, watch } = form;
  const err = (p: string) => errorAt(formState.errors, p);
  const [code, validFrom, validTo, negotiating, file] = watch([
    'code',
    'validFrom',
    'validTo',
    'negotiating',
    'file',
  ]);

  // Tự động mở sidebar xem PDF nếu được yêu cầu từ ngoài (nhấn vào file scan) hoặc khi HĐ/file có sẵn
  useEffect(() => {
    if (open) {
      if (initialShowPdf || Boolean(current?.file?.url || current?.documentUrl || initial.file?.url)) {
        setShowPdfSidebar(true);
      } else {
        setShowPdfSidebar(false);
      }
    }
  }, [open, initialShowPdf, current?.file?.url, current?.documentUrl, initial.file?.url]);

  const preview =
    validTo && validFrom && validTo >= validFrom ? contractStatus({ negotiating, validTo }, today()) : null;

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: contract?.id, input: toContractInput(values, supplierId) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  const pdfUrl = file?.url || current?.documentUrl || current?.file?.url;
  const pdfName = file?.name || (code ? `${code}.pdf` : 'hop-dong.pdf');

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={contract ? `Sửa HĐ ${contract.code}` : 'Thêm hợp đồng giá'}
      description={supplierName}
      dirty={formState.isDirty}
      submitting={save.isPending}
      onSubmit={submit}
      size={showPdfSidebar ? 'wide' : 'drawer'}
      headerEnd={
        file ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPdfSidebar((prev) => !prev)}
            className="text-caption"
            title={showPdfSidebar ? 'Ẩn sidebar xem PDF' : 'Mở sidebar xem PDF'}
          >
            {showPdfSidebar ? (
              <>
                <PanelRightClose aria-hidden className="size-3.5" />
                Thu gọn PDF
              </>
            ) : (
              <>
                <PanelRightOpen aria-hidden className="size-3.5" />
                Xem PDF
              </>
            )}
          </Button>
        ) : null
      }
    >
      <div className={cn('grid gap-6', showPdfSidebar ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1')}>
        {/* CỘT BÊN TRÁI: Thêm và chỉnh sửa thông tin hợp đồng */}
        <div className="flex flex-col gap-4">
          {API_LIMITED && (
            <Banner
              variant="info"
              title="Lưu số HĐ, hiệu lực và file scan Cloudinary"
              detail="Số HĐ, ngày hiệu lực và file scan hợp đồng được lưu trữ an toàn. Loại HĐ, đang đàm phán và ghi chú tạm thời chưa lưu vào CSDL (chờ BE-PRC-27)."
            />
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="ct-code" label="Số HĐ" required error={err('code')} hint="vd STT-2026-01">
              <Input
                {...fieldA11y('ct-code', err('code'), true)}
                {...register('code', { setValueAs: (v: string) => v.toUpperCase() })}
                className="font-mono uppercase"
              />
            </FormField>

            <FormField id="ct-kind" label="Loại HĐ" required error={err('kind')}>
              <Controller
                control={control}
                name="kind"
                render={({ field }) => (
                  <Select value={field.value} onValueChange={field.onChange} disabled={API_LIMITED}>
                    <SelectTrigger ref={field.ref} className="w-full" {...fieldA11y('ct-kind', err('kind'))}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CONTRACT_KINDS.map((k) => (
                        <SelectItem key={k} value={k}>
                          {CONTRACT_KIND_LABELS[k]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </FormField>

            <FormField id="ct-from" label="Hiệu lực từ" required error={err('validFrom')}>
              <Controller
                control={control}
                name="validFrom"
                rules={{ deps: ['validTo'] }}
                render={({ field }) => (
                  <DatePicker
                    {...fieldA11y('ct-from', err('validFrom'))}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    className="w-full"
                  />
                )}
              />
            </FormField>

            <FormField id="ct-to" label="Hiệu lực đến" required error={err('validTo')}>
              <Controller
                control={control}
                name="validTo"
                render={({ field }) => (
                  <DatePicker
                    {...fieldA11y('ct-to', err('validTo'))}
                    ref={field.ref}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    className="w-full"
                  />
                )}
              />
            </FormField>

            <div className="flex items-start gap-3 rounded-md border border-rule bg-sheet-2 px-3 py-2.5 sm:col-span-2">
              <Controller
                control={control}
                name="negotiating"
                render={({ field }) => (
                  <Switch
                    id="ct-neg"
                    disabled={API_LIMITED}
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-describedby="ct-neg-hint"
                  />
                )}
              />
              <div className="grid gap-0.5">
                <label htmlFor="ct-neg" className="text-table font-medium text-ink">
                  Đang đàm phán
                </label>
                <p id="ct-neg-hint" className="text-caption text-ink-3">
                  Bảng giá theo HĐ này chỉ lưu nháp, chưa gửi duyệt được.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-caption text-ink-2 sm:col-span-2" aria-live="polite">
              Trạng thái tính từ ngày:
              {preview ? (
                <StatusBadge
                  entity="contract"
                  status={preview}
                  suffix={
                    preview === 'expiring' ? `· còn ${contractDaysLeft({ validTo }, today())} ngày` : undefined
                  }
                />
              ) : (
                <span className="text-ink-3">chọn đủ ngày hiệu lực</span>
              )}
            </div>

            {/* File scan hợp đồng - Tích hợp Cloudinary */}
            <div className="sm:col-span-2">
              <Controller
                control={control}
                name="file"
                render={({ field }) => (
                  <ContractFileField
                    value={field.value}
                    onChange={(newFile) => {
                      field.onChange(newFile);
                      if (newFile) {
                        setShowPdfSidebar(true);
                      }
                    }}
                    onPreview={() => setShowPdfSidebar((prev) => !prev)}
                    showPreviewActive={showPdfSidebar}
                  />
                )}
              />
            </div>

            <FormField id="ct-note" label="Ghi chú" error={err('note')} className="sm:col-span-2">
              <Textarea
                {...fieldA11y('ct-note', err('note'))}
                {...register('note')}
                disabled={API_LIMITED}
                rows={2}
              />
            </FormField>
          </div>
        </div>

        {/* CỘT BÊN PHẢI: SIDEBAR XEM HỢP ĐỒNG + NÚT TẢI FILE PDF */}
        {showPdfSidebar && (
          <aside className="flex flex-col gap-3 rounded-lg border border-rule bg-sheet-2 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-rule pb-3">
              <div className="flex min-w-0 items-center gap-2">
                <FileText aria-hidden className="size-4 shrink-0 text-gold" />
                <span className="truncate font-mono text-table font-medium text-ink" title={pdfName}>
                  {pdfName}
                </span>
                {file?.pages ? (
                  <span className="shrink-0 text-caption text-ink-3">· {file.pages} trang</span>
                ) : null}
              </div>

              <div className="flex items-center gap-2">
                {/* NÚT TẢI FILE PDF VỀ MÁY */}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => downloadContractPdf(pdfUrl, pdfName, file?.mimeType)}
                  disabled={!pdfUrl}
                  title="Tải file PDF về máy tính"
                  className="font-medium"
                >
                  <Download aria-hidden className="size-3.5" />
                  Tải file PDF
                </Button>

                {pdfUrl && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    asChild
                    title="Mở tài liệu trong tab mới"
                  >
                    <a href={pdfUrl} target="_blank" rel="noopener noreferrer">
                      <ExternalLink aria-hidden className="size-4" />
                    </a>
                  </Button>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShowPdfSidebar(false)}
                  title="Đóng sidebar xem PDF"
                >
                  <PanelRightClose aria-hidden className="size-4" />
                </Button>
              </div>
            </div>

            {/* KHUNG XEM PDF HOẶC ẢNH */}
            <div className="flex min-h-[580px] flex-1 flex-col overflow-hidden rounded-md border border-rule bg-white shadow-inner">
              {pdfUrl ? (
                file?.mimeType === 'image/jpeg' || file?.mimeType === 'image/png' ? (
                  <div className="flex flex-1 items-center justify-center overflow-auto p-4 bg-sheet-2">
                    <img src={pdfUrl} alt={pdfName} className="max-h-[560px] max-w-full rounded object-contain shadow" />
                  </div>
                ) : (
                  <iframe
                    src={`${pdfUrl}#toolbar=1`}
                    className="h-full min-h-[580px] w-full border-0"
                    title={pdfName}
                  />
                )
              ) : file ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center bg-sheet">
                  <FileText className="size-12 text-gold" strokeWidth={1.5} />
                  <div className="flex flex-col gap-1 max-w-sm">
                    <p className="font-semibold text-ink">{file.name}</p>
                    <p className="text-caption text-ink-3">
                      {file.pages} trang · File scan trong dữ liệu mẫu
                    </p>
                    <p className="mt-2 text-caption text-ink-3">
                      Hãy chọn hoặc kéo thả file PDF mới vào biểu mẫu bên trái để tải lên Cloudinary và xem trực tiếp tại đây.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 p-8 text-center bg-sheet text-ink-3">
                  <FileText className="size-10 text-ink-4" strokeWidth={1.5} />
                  <p className="text-table text-ink-2 font-medium">Chưa có file scan hợp đồng</p>
                  <p className="text-caption max-w-xs">
                    Kéo thả hoặc tải file PDF lên từ khung bên trái để xem trước hợp đồng ngay tại đây.
                  </p>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </EditSheet>
  );
}
