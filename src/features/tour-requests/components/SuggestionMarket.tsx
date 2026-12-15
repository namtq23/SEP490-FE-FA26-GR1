import { Link } from 'react-router';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';
import { aspectLabel } from '../utils/feedback-aspect';

type Evidence = NonNullable<SuggestionCandidate['risks']>[number];
type Quote = NonNullable<Evidence['quotes']>[number];

/** Số mục hiện sẵn mỗi danh sách; phần còn lại thu gọn. */
const VISIBLE = 2;

/** Bỏ câu trích trùng nội dung (nhiều đoàn có thể viết y hệt). */
function uniqueQuotes(quotes: Quote[] = []) {
  const seen = new Set<string>();
  return quotes.filter((q) => {
    const key = (q.quoteVi ?? q.quote).trim().toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function QuoteLink({ q }: { q: Quote }) {
  const text = q.quoteVi ?? q.quote;
  return (
    <Link
      className="line-clamp-2 italic underline decoration-dotted"
      title={`Phản hồi #${q.feedbackId}: ${text}`}
      to={'/quotes/' + q.quotationId + '/feedback'}
    >
      “{text}”
    </Link>
  );
}

function EvidenceItem({ v, risk }: { v: Evidence; risk: boolean }) {
  const quotes = uniqueQuotes(v.quotes);
  const [first, ...rest] = quotes;
  const count = v.feedbackIds.length;
  return (
    <li className="mb-1">
      <p className={risk ? 'text-danger' : 'text-success'}>
        <span className="font-medium">{v.target.name}</span> · {aspectLabel(v.aspect)} · {v.groupCount} đoàn
      </p>
      {first ? (
        <>
          <QuoteLink q={first} />
          {rest.length > 0 && (
            <details className="text-xs">
              <summary className="cursor-pointer text-muted-foreground">+{rest.length} ý kiến khác</summary>
              {rest.map((q) => (
                <QuoteLink key={q.feedbackId} q={q} />
              ))}
            </details>
          )}
        </>
      ) : (
        count > 0 && (
          <p className="text-xs text-muted-foreground" title={v.feedbackIds.map((id) => '#' + id).join(', ')}>
            {count} phản hồi
          </p>
        )
      )}
    </li>
  );
}

function EvidenceList({ items, risk }: { items?: Evidence[]; risk: boolean }) {
  if (!items?.length) return null;
  const title = risk ? 'Rủi ro' : 'Thế mạnh';
  const shown = items.slice(0, VISIBLE);
  const hidden = items.slice(VISIBLE);
  return (
    <div className="mt-2 text-sm">
      <p className="font-semibold">
        {title} ({items.length})
      </p>
      <ul aria-label={title}>
        {shown.map((v, i) => (
          <EvidenceItem key={i} v={v} risk={risk} />
        ))}
      </ul>
      {hidden.length > 0 && (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Xem thêm {hidden.length} mục
          </summary>
          <ul aria-label={title + ' khác'}>
            {hidden.map((v, i) => (
              <EvidenceItem key={i} v={v} risk={risk} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

export function SuggestionMarket({ c }: { c: SuggestionCandidate }) {
  if (!c.marketFit) return null;
  const fit = c.marketFit;
  return (
    <section aria-label="Mức hợp thị trường">
      <p>
        {fit.confidence === 'WEAK' ? 'Tham khảo · ' : ''}
        {fit.marketSegment ? `Hợp khách ${fit.marketSegment.name}` : 'Hợp thị trường'}:{' '}
        {Math.min(5, Math.max(1, Math.ceil(fit.normalized * 5)))}/5 · {fit.groupCount} đoàn
      </p>
      <meter min={0} max={1} value={fit.normalized} aria-label="Mức hợp thị trường" />
      {c.marketNote && <p>{c.marketNote}</p>}
      <EvidenceList items={c.risks} risk />
      <EvidenceList items={c.strengths} risk={false} />
      {c.crossMarket?.map((m) => (
        <p key={m.marketSegment.id}>
          Khách {m.marketSegment.name}: {Math.round(m.normalized * 100)}% · {m.groupCount} đoàn
        </p>
      ))}
      {c.recommendFixed && (
        <p>Nên dùng bản đã chỉnh · điểm sau chỉnh {Math.round((c.scoreIfFixed ?? 0) * 100)}</p>
      )}
    </section>
  );
}
