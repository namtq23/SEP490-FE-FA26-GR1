import { Link } from 'react-router';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber } from '@/lib/format';
import type { CriterionRank } from '../../utils/feedback-criteria';
import { Score } from './FeedbackScoreTable';

/** UC-D08 "theo tiêu chí": tiêu chí kém nhất trên đầu, kèm tour chấm thấp nhất để lần ra NCC/HDV. */
export function FeedbackCriteriaTable({ rows }: { rows: CriterionRank[] }) {
  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tiêu chí</TableHead>
            <TableHead className="text-right">Điểm TB</TableHead>
            <TableHead>Tour điểm thấp nhất</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((c) => (
            <TableRow key={c.code}>
              <TableCell className="font-medium">{c.name}</TableCell>
              <TableCell className="text-right">
                <Score value={c.average} />
              </TableCell>
              <TableCell className="whitespace-normal">
                {c.lowestTours.length === 0 ? (
                  <span className="text-ink-3">—</span>
                ) : (
                  <ul className="flex flex-col gap-0.5">
                    {c.lowestTours.map((t) => (
                      <li key={t.quotationId}>
                        <Link
                          className="text-primary-ink hover:underline"
                          to={`/quotes/${t.quotationId}/feedback`}
                        >
                          {t.tourName}
                        </Link>
                        <span className="text-caption text-ink-3">
                          {' '}
                          · {t.partnerName} · {formatNumber(t.score, 2)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
