import type { ItineraryDraft } from '../services/itinerary-drafts';
import { DRAFT_LABELS as labels } from '../utils/itinerary-draft';

function Section({ title, items }: { title: string; items: string[] }) {
  if (!items.length) return null;
  return (
    <section className="mt-3">
      <h5 className="text-xs font-semibold text-ink-2">{title}</h5>
      <ul className="mt-1 list-disc pl-4 text-xs text-ink-2">
        {items.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </section>
  );
}

/** Cột phải của nháp: điểm + điểm thành phần, ước giá, giả định và câu cần hỏi lại — chia mục có tiêu đề. */
export function DraftSummary({ draft }: { draft: ItineraryDraft }) {
  const e = draft.estimate;
  return (
    <aside className="rounded-md border border-rule p-3 text-sm">
      <p className="text-ink-2">
        Đánh giá <strong className="text-lg text-ink">{Math.round(draft.score * 100)}</strong>/100
      </p>
      <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
        {Object.entries(draft.scoreParts).map(([k, v]) => (
          <div key={k} className="flex justify-between">
            <dt className="text-ink-3">{labels[k] ?? k}</dt>
            <dd className="text-ink-2">{Math.round(v * 100)}%</dd>
          </div>
        ))}
      </dl>
      <section className="mt-3">
        <h5 className="text-xs font-semibold text-ink-2">Ước giá</h5>
        {e?.error ? (
          <p className="text-xs text-ink-3">Chưa ước giá: {e.error}</p>
        ) : e ? (
          <p className="text-xs text-ink-2">
            {e.pricePerPerson ?? 'Chưa có giá'} {e.currency}/khách · {e.missingPriceCount} dòng thiếu giá ·{' '}
            {e.withinBudget === null
              ? 'chưa kết luận ngân sách'
              : e.withinBudget
                ? 'trong ngân sách'
                : 'vượt ngân sách'}
          </p>
        ) : (
          <p className="text-xs text-ink-3">Chưa có</p>
        )}
      </section>
      <Section title="Giả định cần kiểm tra" items={draft.plan.assumptions} />
      <Section title="Cần hỏi lại khách" items={draft.plan.openQuestions} />
    </aside>
  );
}
