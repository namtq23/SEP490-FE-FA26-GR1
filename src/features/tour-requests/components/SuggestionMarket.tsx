import { Link } from 'react-router';
import type { SuggestionCandidate } from '../services/tour-request-ai.types';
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
      {(['risks', 'strengths'] as const).map((kind) => (
        <ul key={kind} aria-label={kind === 'risks' ? 'Rủi ro' : 'Thế mạnh'}>
          {c[kind]?.map((v, i) => (
            <li key={i} className={kind === 'risks' ? 'text-red-700' : 'text-green-700'}>
              {v.target.name} · {v.aspect} · {v.groupCount} đoàn{' '}
              {v.quotes?.map((q) => (
                <Link
                  key={q.feedbackId}
                  className="underline"
                  title={q.quoteVi ?? q.quote}
                  to={'/quotes/' + q.quotationId + '/feedback'}
                >
                  Phản hồi #{q.feedbackId}: {q.quoteVi ?? q.quote}
                </Link>
              ))}
              {!v.quotes?.length && v.feedbackIds.map((id) => <span key={id}>[Phản hồi #{id}] </span>)}
            </li>
          ))}
        </ul>
      ))}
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
