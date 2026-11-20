import { clsx } from 'clsx';
import { Undo2, X } from 'lucide-react';
import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Textarea } from '@/components/ui/textarea';
import { RETURN_REASON_LABELS, type ReturnReason } from '@/features/price-sheets/services/price-sheet.types';

export const RETURN_NOTE_MAX = 500;

interface ReturnPanelProps {
  submitterName: string;
  reason: ReturnReason | null;
  onReason: (r: ReturnReason) => void;
  note: string;
  onNote: (v: string) => void;
  flagged: { key: string; label: string }[];
  onUnflag: (key: string) => void;
  /** Hiện lỗi sau khi bấm "Trả về". */
  showErrors: boolean;
  busy: boolean;
  onCancel: () => void;
  onSubmit: () => void;
}

/**
 * Panel trả về (không modal, thay chỗ khung PDF): lý do bắt buộc, ghi chú bắt buộc, "Ô liên quan".
 * Bấm ô hoặc Space trên ma trận để gắn/bỏ. Esc = Huỷ.
 */
export function ReturnPanel(p: ReturnPanelProps) {
  const { onCancel } = p;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (e.target instanceof HTMLTextAreaElement) return void e.target.blur();
      onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCancel]);

  const reasonError = p.showErrors && !p.reason;
  const noteError = p.showErrors && !p.note.trim();
  const count = p.flagged.length;

  return (
    <section aria-labelledby="return-title" className="flex min-h-0 flex-1 flex-col bg-sheet">
      <header className="flex items-start gap-2 border-b border-rule px-4 py-3">
        <Undo2 aria-hidden className="mt-1 size-4 text-danger" />
        <div className="min-w-0 flex-1">
          <h2 id="return-title" className="text-body font-semibold text-ink">
            Trả về bảng giá
          </h2>
          <p className="text-caption text-ink-3">{p.submitterName} nhận lý do, ghi chú và các ô được gắn</p>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label="Huỷ trả về (Esc)" onClick={p.onCancel}>
          <X />
        </Button>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-4 py-4">
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 text-table font-medium text-ink">Lý do (bắt buộc)</legend>
          <RadioGroup
            value={p.reason ?? ''}
            onValueChange={(v) => p.onReason(v as ReturnReason)}
            className="grid grid-cols-2 gap-2"
            aria-invalid={reasonError}
          >
            {(Object.keys(RETURN_REASON_LABELS) as ReturnReason[]).map((r) => (
              <label
                key={r}
                className={clsx(
                  'flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2.5 text-table',
                  p.reason === r
                    ? 'border-primary bg-primary-wash text-ink'
                    : 'border-rule-strong bg-sheet text-ink-2',
                )}
              >
                <RadioGroupItem value={r} />
                {RETURN_REASON_LABELS[r]}
              </label>
            ))}
          </RadioGroup>
          {reasonError && <p className="text-caption text-danger">Chọn lý do trả về</p>}
        </fieldset>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="return-note" className="text-table font-medium text-ink">
            Ghi chú (bắt buộc)
          </label>
          <Textarea
            id="return-note"
            rows={4}
            value={p.note}
            maxLength={RETURN_NOTE_MAX * 2}
            aria-invalid={noteError}
            aria-describedby="return-note-help"
            placeholder="vd Ocean Suite × Âu–Mỹ–Úc thiếu phụ thu phòng đơn; HĐ trang 3 ghi PT đơn 2.400.000."
            onChange={(e) => p.onNote(e.target.value)}
          />
          <p
            id="return-note-help"
            className={clsx('flex justify-between text-caption', noteError ? 'text-danger' : 'text-ink-3')}
          >
            <span>{noteError ? 'Nhập ghi chú lý do trả về' : ''}</span>
            <span className="tabular-nums">
              {p.note.length}/{RETURN_NOTE_MAX}
            </span>
          </p>
        </div>
        <div className="flex flex-col gap-2">
          <h3 className="text-table font-medium text-ink">Ô liên quan ({count})</h3>
          <p className="text-caption text-ink-3">
            Bấm ô trên ma trận hoặc nhấn <kbd className="kbd">Space</kbd> để gắn / bỏ gắn.
          </p>
          <ul className="flex flex-wrap gap-2" aria-live="polite">
            {p.flagged.map((f) => (
              <li
                key={f.key}
                className="inline-flex items-center gap-1 rounded-sm border border-danger bg-danger-wash px-2 py-1 text-caption text-danger"
              >
                {f.label}
                <button
                  type="button"
                  aria-label={`Bỏ gắn ${f.label}`}
                  className="rounded-sm hover:bg-sheet"
                  onClick={() => p.onUnflag(f.key)}
                >
                  <X aria-hidden className="size-3" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <footer className="flex justify-end gap-2 border-t border-rule-strong px-4 py-3">
        <Button variant="outline" onClick={p.onCancel}>
          Huỷ
        </Button>
        <Button variant="destructive" disabled={p.busy} onClick={p.onSubmit}>
          Trả về{count ? ` (${count} ô)` : ''}
        </Button>
      </footer>
    </section>
  );
}
