import { Download, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { buildXlsx, downloadBlob, readFileBuffer, readXlsx } from '@/lib/xlsx';
import { useAddGuests } from '../../hooks/use-quotation-guests';
import type { GuestInput, VisaTypeOption } from '../../services/quotation-guests.api';
import { GUEST_HEADERS, guestTemplateGrid, parseGuestGrid } from '../../utils/guest-import';

/** UC-D02: nhập danh sách đoàn từ Excel (mẫu 10 cột). Xem trước, có lỗi thì không nhập dòng nào. */
export function GuestImportPanel({
  quoteId,
  countries,
  visaTypes,
}: {
  quoteId: string;
  countries: { id: number; name: string; code?: string }[];
  visaTypes: VisaTypeOption[];
}) {
  const [parsed, setParsed] = useState<{ file: string; guests: GuestInput[]; errors: string[] } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const add = useAddGuests(quoteId);

  const reset = () => {
    setParsed(null);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const grid = await readXlsx(await readFileBuffer(file));
      setParsed({ file: file.name, ...parseGuestGrid(grid, countries, visaTypes) });
    } catch {
      setParsed({ file: file.name, guests: [], errors: ['Không đọc được file. Dùng file .xlsx theo mẫu.'] });
    }
  };

  const template = () =>
    downloadBlob(
      buildXlsx(guestTemplateGrid(visaTypes[0]?.name), {
        sheetName: 'Danh sách khách',
        boldRows: [0],
        freezeRows: 1,
        colWidths: GUEST_HEADERS.map((h) => Math.max(14, h.length + 2)),
      }),
      'mau-danh-sach-khach.xlsx',
    );

  return (
    <section className="flex flex-col gap-3 rounded-md border border-dashed border-rule-strong p-4" aria-label="Nhập danh sách từ Excel">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="mr-auto font-serif text-body font-semibold text-ink">Nhập danh sách từ Excel</h3>
        <Button size="sm" variant="outline" onClick={template}>
          <Download aria-hidden /> File mẫu
        </Button>
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx"
          className="sr-only"
          aria-label="Chọn file Excel danh sách khách"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <Button size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
          <Upload aria-hidden /> Chọn file .xlsx
        </Button>
      </div>
      <p className="text-caption text-ink-3">
        Cột "Loại visa" ghi đúng tên hoặc mã trong danh mục (để trống nếu khách không làm visa qua BBK). "Yêu cầu
        đặc biệt" ghi cách nhau bằng dấu phẩy: Ăn chay, Dị ứng, Y tế, Xe lăn, Phòng đơn, Khác.
      </p>
      {parsed && parsed.errors.length > 0 && (
        <Banner
          variant="danger"
          title={`${parsed.file}: ${parsed.errors.length} lỗi, chưa nhập dòng nào`}
          detail={
            <ul className="list-disc pl-5">
              {parsed.errors.slice(0, 12).map((e) => (
                <li key={e}>{e}</li>
              ))}
              {parsed.errors.length > 12 && <li>… và {parsed.errors.length - 12} lỗi khác</li>}
            </ul>
          }
        />
      )}
      {parsed && parsed.errors.length === 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-body text-ink-2">
            {parsed.file}: <b>{parsed.guests.length}</b> khách hợp lệ.
          </span>
          <Button size="sm" disabled={add.isPending} onClick={() => add.mutate(parsed.guests, { onSuccess: reset })}>
            Nhập {parsed.guests.length} khách
          </Button>
          <Button size="sm" variant="outline" onClick={reset}>
            Huỷ
          </Button>
        </div>
      )}
    </section>
  );
}
