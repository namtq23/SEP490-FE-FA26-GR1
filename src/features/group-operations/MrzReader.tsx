import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { CheckCircle2, ScanText, TriangleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { countryCodeFrom, countryLabel } from '@/lib/countries';
import { httpClient } from '@/lib/http-client';
import { cn } from '@/lib/utils';
import { stepField, type StepFieldKey } from './evisa-fields';
import { pathOf, valueOf, type GuestFormValues } from './evisa-form';
import { passportTypeLabel, type MrzResult } from './mrz';
import { base64Blob, readMrz, type OcrStage } from './mrz-ocr';

interface Row {
  key: StepFieldKey;
  value: string;
  shown: string;
  /** Số kiểm tra khớp (hoặc trường không có số kiểm tra). */
  ok: boolean;
  note?: string;
}
const SEX: Record<string, string> = { M: 'Nam', F: 'Nữ', X: 'Khác' };

function rows(r: MrzResult): Row[] {
  const nationality = countryCodeFrom(r.nationality) ?? '';
  const fullName = [r.surname, r.givenNames].filter(Boolean).join(' ');
  const type = passportTypeLabel(r.documentType);
  const list: Row[] = [
    {
      key: 'fullName',
      value: fullName,
      shown: fullName,
      ok: !!r.surname && r.namesClean,
      note: r.namesClean ? undefined : 'Có thể đọc nhầm (ký tự < dễ thành K/L) — đối chiếu ảnh rồi mới tick',
    },
    { key: 'surname', value: r.surname, shown: r.surname, ok: !!r.surname && r.namesClean },
    { key: 'givenNames', value: r.givenNames, shown: r.givenNames, ok: r.namesClean },
    {
      key: 'nationality',
      value: nationality,
      shown: nationality ? countryLabel(nationality) : r.nationality,
      ok: !!nationality,
      note: nationality ? undefined : `Mã ${r.nationality} chưa có trong danh sách — chọn tay`,
    },
    { key: 'passportType', value: type, shown: type || r.documentType, ok: !!type },
    {
      key: 'passportNumber',
      value: r.passportNumber,
      shown: r.passportNumber,
      ok: r.valid.passportNumber,
      note: r.valid.passportNumber ? undefined : 'Sai số kiểm tra — có thể đọc nhầm ký tự',
    },
    {
      key: 'dateOfBirth',
      value: r.dateOfBirth,
      shown: r.dateOfBirth,
      ok: r.valid.dateOfBirth && !!r.dateOfBirth,
      note: r.valid.dateOfBirth ? undefined : 'Sai số kiểm tra',
    },
    { key: 'sex', value: r.sex, shown: SEX[r.sex] ?? '', ok: !!r.sex },
    {
      key: 'passportExpiresOn',
      value: r.expiryDate,
      shown: r.expiryDate,
      ok: r.valid.expiryDate && !!r.expiryDate,
      note: r.valid.expiryDate ? undefined : 'Sai số kiểm tra',
    },
  ];
  return list.filter((row) => row.shown);
}

/**
 * Đọc dòng MRZ trên ảnh trang hộ chiếu để điền sẵn họ tên, quốc tịch, số hộ chiếu, ngày sinh, giới tính,
 * ngày hết hạn và loại hộ chiếu. OCR chạy trên trình duyệt; người dùng xem lại và chọn ô nào điền.
 */
export function MrzReader({
  groupId,
  documentId,
  disabled,
}: {
  groupId: number;
  documentId: number | null | undefined;
  disabled?: boolean;
}) {
  const { setValue, getValues } = useFormContext<GuestFormValues>();
  const [stage, setStage] = useState<OcrStage | null>(null);
  const [result, setResult] = useState<{ rows: Row[]; composite: boolean } | null>(null);
  const [picked, setPicked] = useState<Set<StepFieldKey>>(new Set());
  const [error, setError] = useState('');
  const [applied, setApplied] = useState('');

  async function run() {
    if (!documentId) return;
    setError('');
    setApplied('');
    setResult(null);
    try {
      setStage('loading');
      const doc = await httpClient.get<{ mimeType: string; contentBase64: string }>(
        `/group-operations/${groupId}/documents/${documentId}`,
      );
      const mrz = await readMrz(base64Blob(doc.contentBase64, doc.mimeType), setStage);
      if (!mrz) {
        setError(
          'Không tìm thấy 2 dòng MRZ. Chụp rõ 2 dòng chữ ở cuối trang thông tin (không loá, không nghiêng) rồi thử lại.',
        );
        return;
      }
      const list = rows(mrz);
      setResult({ rows: list, composite: mrz.valid.composite });
      setPicked(new Set(list.filter((r) => r.ok && r.value).map((r) => r.key)));
    } catch (e) {
      setError(e instanceof Error ? `Không đọc được ảnh: ${e.message}` : 'Không đọc được ảnh');
    } finally {
      setStage(null);
    }
  }
  function apply() {
    if (!result) return;
    const chosen = result.rows.filter((r) => picked.has(r.key) && r.value);
    for (const row of chosen)
      setValue(pathOf(row.key), row.value, { shouldDirty: true, shouldTouch: true, shouldValidate: true });
    if (chosen.length) setValue('profile.verification', '', { shouldDirty: true });
    setApplied(`Đã điền ${chosen.length} ô từ MRZ. Kiểm tra lại với ảnh trước khi lưu.`);
    setResult(null);
  }

  const busy = !!stage;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="button" size="sm" disabled={disabled || busy || !documentId} onClick={() => void run()}>
          <ScanText aria-hidden />
          {stage === 'loading'
            ? 'Đang tải bộ đọc…'
            : stage === 'reading'
              ? 'Đang đọc MRZ…'
              : 'Đọc từ ảnh hộ chiếu'}
        </Button>
        <span className="text-caption text-ink-3">
          {documentId
            ? 'Điền sẵn họ tên, quốc tịch, số hộ chiếu, ngày sinh, giới tính, ngày hết hạn từ 2 dòng MRZ.'
            : 'Chọn hoặc tải ảnh trang thông tin hộ chiếu trước.'}
          {stage === 'loading' && ' Lần đầu tải bộ đọc ~7 MB.'}
        </span>
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-1.5 text-caption text-danger">
          <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0" /> {error}
        </p>
      )}
      {applied && (
        <p role="status" className="flex items-center gap-1.5 text-caption text-success">
          <CheckCircle2 aria-hidden className="size-3.5" /> {applied}
        </p>
      )}
      {result && (
        <div
          className="grid gap-2 rounded-md border border-rule bg-sheet p-3"
          role="region"
          aria-label="Kết quả đọc MRZ"
        >
          {!result.composite && (
            <p className="text-caption text-danger">
              Số kiểm tra tổng không khớp: có ký tự đọc nhầm. Chỉ điền các ô đánh dấu ✓ và đối chiếu lại ảnh.
            </p>
          )}
          <table className="text-body-sm w-full">
            <thead className="text-left text-caption text-ink-3">
              <tr>
                <th className="w-8 py-1" />
                <th className="py-1 font-normal">Trường</th>
                <th className="py-1 font-normal">Đọc được</th>
                <th className="py-1 font-normal">Đang có</th>
              </tr>
            </thead>
            <tbody>
              {result.rows.map((row) => {
                const current = String(valueOf(getValues(), row.key) ?? '');
                return (
                  <tr key={row.key} className="border-t border-rule align-top">
                    <td className="py-1.5">
                      <input
                        type="checkbox"
                        className="size-4 accent-primary"
                        aria-label={`Điền ${stepField(row.key).label}`}
                        disabled={!row.value}
                        checked={picked.has(row.key)}
                        onChange={(e) =>
                          setPicked((s) => {
                            const next = new Set(s);
                            if (e.target.checked) next.add(row.key);
                            else next.delete(row.key);
                            return next;
                          })
                        }
                      />
                    </td>
                    <td className="py-1.5 text-ink-2">{stepField(row.key).label}</td>
                    <td className={cn('py-1.5 font-medium', !row.ok && 'text-danger')}>
                      {row.ok ? '✓ ' : '⚠ '}
                      {row.shown}
                      {row.note && <span className="block text-caption font-normal">{row.note}</span>}
                    </td>
                    <td className="py-1.5 text-ink-3">{current || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" disabled={!picked.size} onClick={apply}>
              Điền {picked.size} ô đã chọn
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={() => setResult(null)}>
              Bỏ qua
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
