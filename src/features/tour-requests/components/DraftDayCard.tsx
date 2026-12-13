import type { DraftIssue, ItineraryDraft } from '../services/itinerary-drafts';
import { DRAFT_KIND_LABEL, DRAFT_LABELS, DRAFT_MEAL_LABEL } from '../utils/itinerary-draft';

type Day = ItineraryDraft['plan']['days'][number];

/**
 * Một ngày của nháp: mỗi dịch vụ một dòng (loại · tên · bữa), ghi chú nhỏ bên dưới. Lỗi/cảnh báo của BE gắn
 * đúng dòng theo `ref` (viền đỏ + câu lỗi ngay dưới dòng); lỗi cả ngày ở cuối thẻ. "Vì sao" thu gọn.
 */
export function DraftDayCard({ day, issues }: { day: Day; issues: DraftIssue[] }) {
  const own = issues.filter((i) => i.day === day.dayNumber);
  const dayLevel = own.filter((i) => !i.ref || !day.items.some((it) => it.ref === i.ref));
  return (
    <article
      aria-label={`Ngày ${day.dayNumber}`}
      className={`rounded-md border p-3 ${own.length ? 'border-danger' : 'border-rule'}`}
    >
      <h4 className="text-sm font-semibold text-ink">
        Ngày {day.dayNumber} · {day.title}
      </h4>
      {day.description && <p className="mt-0.5 text-xs text-ink-3">{day.description}</p>}
      <ul className="mt-2 flex flex-col gap-1">
        {day.items.map((item, i) => {
          const errors = own.filter((x) => item.ref && x.ref === item.ref);
          return (
            <li
              key={i}
              className={`rounded-sm border-l-2 px-2 py-1 ${errors.length ? 'border-danger bg-danger-wash' : 'border-rule'}`}
            >
              <div className="flex flex-wrap items-baseline gap-x-2 text-sm">
                <span className="w-16 shrink-0 text-xs text-ink-3">
                  {DRAFT_KIND_LABEL[item.kind ?? ''] ?? DRAFT_LABELS[item.source] ?? ''}
                </span>
                <span className="font-medium text-ink">{item.name}</span>
                {item.meals?.length ? (
                  <span className="text-xs text-ink-2">
                    {item.meals.map((m) => DRAFT_MEAL_LABEL[m] ?? m).join(', ')}
                  </span>
                ) : null}
              </div>
              {item.note && <p className="ml-18 text-xs text-ink-3">{item.note}</p>}
              {errors.map((e, j) => (
                <p key={j} className="ml-18 text-xs text-danger">
                  {e.message}
                </p>
              ))}
            </li>
          );
        })}
      </ul>
      {dayLevel.map((e, j) => (
        <p key={j} className="mt-2 text-xs text-danger">
          {e.message}
        </p>
      ))}
      {day.why?.length ? (
        <details className="mt-2 text-xs text-ink-3">
          <summary className="cursor-pointer">Vì sao chọn</summary>
          {day.why.map((why, i) => (
            <p key={i} className="mt-1">
              {why.text}
              {why.feedbackIds.map((id) => ` [Phản hồi #${id}]`).join('')}
            </p>
          ))}
        </details>
      ) : null}
    </article>
  );
}
