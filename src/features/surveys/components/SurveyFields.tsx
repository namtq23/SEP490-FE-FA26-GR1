import { DatePicker } from '@/components/common/DatePicker';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { ISODate } from '@/types/common';

/** Ngày khảo sát (bắt buộc, không ở tương lai) — lỗi hiện ngay cạnh trường. */
export function SurveyDateField({
  value,
  max,
  error,
  onChange,
}: {
  value: ISODate;
  max: ISODate;
  error: string | null;
  onChange: (value: ISODate) => void;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Label htmlFor="survey-date" className="text-caption font-semibold text-ink-2">
        Ngày khảo sát <span className="font-normal text-ink-3">(bắt buộc)</span>
      </Label>
      <DatePicker
        id="survey-date"
        max={max}
        value={value}
        onChange={onChange}
        invalid={!!error}
        describedBy={error ? 'survey-date-error' : undefined}
        className="w-44"
      />
      {error && (
        <span id="survey-date-error" className="text-caption text-danger">
          {error}
        </span>
      )}
    </div>
  );
}

/** Khối "Nhận xét chung" của phiếu: ô nhập khi sửa nháp, chữ thường khi chỉ đọc. */
export function GeneralNoteCard({
  value,
  editable,
  onChange,
}: {
  value: string;
  editable: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <section
      aria-labelledby="general-note"
      className="rounded-xl border border-rule bg-sheet p-5 shadow-card"
    >
      <h2 id="general-note" className="mb-3 font-serif text-section text-ink">
        Nhận xét chung
      </h2>
      {editable ? (
        <Textarea
          aria-labelledby="general-note"
          rows={3}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="vd Phù hợp làm phương án B cho đoàn Đông Á; theo dõi bữa sáng."
        />
      ) : (
        <p className="text-body text-ink-2">{value || 'Không có nhận xét chung.'}</p>
      )}
    </section>
  );
}
