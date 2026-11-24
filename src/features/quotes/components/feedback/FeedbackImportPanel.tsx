import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useImportFeedback, usePreviewFeedback } from '../../hooks/use-quotation-feedback';
import type { FeedbackPreviewRow, FeedbackRowStatus, FeedbackSource } from '../../services/quotation-feedback.api';
import { readFeedbackFile } from '../../utils/feedback-file';

const SOURCES: { value: FeedbackSource; label: string }[] = [
  { value: 'GOOGLE_FORM', label: 'Google Form' },
  { value: 'WENJUANXING', label: '问卷星' },
];

const STATUS: Record<FeedbackRowStatus, { label: string; tone: string }> = {
  ok: { label: 'Hợp lệ', tone: 'text-success' },
  duplicate: { label: 'Trùng, bỏ qua', tone: 'text-ink-3' },
  no_tour_code: { label: 'Thiếu mã tour', tone: 'text-gold-ink' },
  other_tour: { label: 'Tour khác, bỏ qua', tone: 'text-ink-3' },
  invalid: { label: 'Lỗi, bỏ qua', tone: 'text-danger' },
};

const scoreText = (r: FeedbackPreviewRow) =>
  Object.entries(r.ratings)
    .map(([code, v]) => `${code} ${v}`)
    .join(' · ') || '—';

/** UC-D06: chọn nguồn + file CSV → xem trước từng dòng → chọn gán dòng thiếu mã tour → nhập. */
export function FeedbackImportPanel({ quoteId }: { quoteId: string }) {
  const [source, setSource] = useState<FeedbackSource>('GOOGLE_FORM');
  const [csvText, setCsvText] = useState<string | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [assign, setAssign] = useState<Set<number>>(new Set());
  const inputRef = useRef<HTMLInputElement>(null);
  const preview = usePreviewFeedback(quoteId);
  const doImport = useImportFeedback(quoteId);

  const reset = () => {
    setCsvText(null);
    setFileNote(null);
    setAssign(new Set());
    preview.reset();
    if (inputRef.current) inputRef.current.value = '';
  };

  const runPreview = (text: string, src: FeedbackSource) => {
    setAssign(new Set());
    preview.mutate({ source: src, csvText: text });
  };

  const onFile = async (file: File | undefined) => {
    setFileError(null);
    if (!file) return;
    try {
      const { text, encoding } = await readFeedbackFile(file);
      setCsvText(text);
      setFileNote(`${file.name} · mã ký tự ${encoding.toUpperCase()}`);
      runPreview(text, source);
    } catch (e) {
      reset();
      setFileError(e instanceof Error ? e.message : String(e));
    }
  };

  const p = preview.data;
  const importable = (p?.counts.ok ?? 0) + assign.size;

  return (
    <section className="flex flex-col gap-3 rounded-md border border-rule p-4" aria-label="Nhập feedback từ CSV">
      <h2 className="font-serif text-section text-ink">Nhập feedback từ file CSV</h2>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-caption text-ink-3">Nguồn</span>
        {SOURCES.map((s) => (
          <Button
            key={s.value}
            size="sm"
            variant={source === s.value ? 'default' : 'outline'}
            aria-pressed={source === s.value}
            onClick={() => {
              setSource(s.value);
              if (csvText) runPreview(csvText, s.value);
            }}
          >
            {s.label}
          </Button>
        ))}
        <input
          ref={inputRef}
          type="file"
          accept=".csv,text/csv"
          className="sr-only"
          aria-label="Chọn file CSV"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <Button size="sm" variant="outline" onClick={() => inputRef.current?.click()}>
          <Upload aria-hidden /> Chọn file CSV
        </Button>
        {fileNote && <span className="text-caption text-ink-3">{fileNote}</span>}
      </div>

      {fileError && <Banner variant="danger" title="Không đọc được file" detail={fileError} compact />}
      {preview.error && <Banner variant="danger" title="File không đúng mẫu" detail={preview.error.message} compact />}
      {preview.isPending && <p className="text-caption text-ink-3">Đang đọc file…</p>}

      {p && (
        <>
          <p className="text-body text-ink-2">
            <span className="text-success">{p.counts.ok} hợp lệ</span> · {p.counts.duplicate} trùng ·{' '}
            {p.counts.noTourCode} thiếu mã tour · {p.counts.otherTour} của tour khác ·{' '}
            <span className={p.counts.invalid ? 'text-danger' : ''}>{p.counts.invalid} lỗi</span>
          </p>
          {p.missingCriteria.length > 0 && (
            <Banner
              variant="warning"
              compact
              title="File thiếu cột tiêu chí"
              detail={`Không thấy cột: ${p.missingCriteria.join(', ')}. Kiểm tra form có đủ câu hỏi theo mẫu chưa.`}
            />
          )}
          <div className="max-h-96 overflow-auto rounded-md border border-rule">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14 text-right">Dòng</TableHead>
                  <TableHead className="w-40">Trạng thái</TableHead>
                  <TableHead>Khách</TableHead>
                  <TableHead>Mã tour</TableHead>
                  <TableHead>Điểm</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {p.rows.map((r) => (
                  <TableRow key={r.rowNumber}>
                    <TableCell className="text-right tabular-nums">{r.rowNumber}</TableCell>
                    <TableCell className={STATUS[r.status].tone}>
                      {r.status === 'no_tour_code' ? (
                        <label className="flex items-center gap-2">
                          <Checkbox
                            checked={assign.has(r.rowNumber)}
                            onCheckedChange={(v) => {
                              const next = new Set(assign);
                              if (v === true) next.add(r.rowNumber);
                              else next.delete(r.rowNumber);
                              setAssign(next);
                            }}
                          />
                          Gán vào báo giá này
                        </label>
                      ) : (
                        STATUS[r.status].label
                      )}
                      {r.errors.map((e) => (
                        <span key={e} className="block text-caption">
                          {e}
                        </span>
                      ))}
                    </TableCell>
                    <TableCell>
                      {r.respondentName ?? '—'}
                      {r.nationality && <span className="block text-caption text-ink-3">{r.nationality}</span>}
                    </TableCell>
                    <TableCell>{r.tourCode ?? '—'}</TableCell>
                    <TableCell className="min-w-64 whitespace-normal text-caption tabular-nums">{scoreText(r)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <div className="flex gap-2">
            <Button
              disabled={importable === 0 || doImport.isPending || !csvText}
              onClick={() =>
                csvText &&
                doImport.mutate(
                  { source, csvText, assignRowNumbers: [...assign] },
                  { onSuccess: reset },
                )
              }
            >
              Nhập {importable} phản hồi
            </Button>
            <Button variant="outline" onClick={reset} disabled={doImport.isPending}>
              Huỷ
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
