import { Link, useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { formatDate } from '@/lib/format';
import { FeedbackCriteriaTable } from '../components/feedback/FeedbackCriteriaTable';
import { FeedbackScoreTable, Score } from '../components/feedback/FeedbackScoreTable';
import { useFeedbackReport } from '../hooks/use-feedback-report';
import type { FeedbackReport } from '../services/feedback-report.types';
import { rankCriteria } from '../utils/feedback-criteria';

const monthLabel = (m: string) => `${m.slice(5)}/${m.slice(0, 4)}`;

/** UC-D08 — Báo cáo feedback: điểm khách chấm sau tour theo đối tác, tour, tháng và tiêu chí. */
export function FeedbackReportPage() {
  const [params, setParams] = useSearchParams();
  const from = params.get('from') ?? '';
  const to = params.get('to') ?? '';
  const reversed = !!from && !!to && from > to;
  const report = useFeedbackReport(reversed ? {} : { from: from || undefined, to: to || undefined });

  const setMonth = (key: 'from' | 'to', value: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Báo cáo feedback"
        description="Điểm khách chấm sau tour (1–5), tính theo tháng kết thúc tour"
        actions={
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <Input
              type="month"
              aria-label="Từ tháng"
              className="min-w-0 flex-1 sm:w-40 sm:flex-none"
              value={from}
              onChange={(e) => setMonth('from', e.target.value)}
            />
            <span className="text-ink-3">–</span>
            <Input
              type="month"
              aria-label="Đến tháng"
              className="min-w-0 flex-1 sm:w-40 sm:flex-none"
              value={to}
              onChange={(e) => setMonth('to', e.target.value)}
            />
            <Button variant="outline" asChild>
              <Link to="/reports">← Báo cáo</Link>
            </Button>
          </div>
        }
      />

      {reversed && <Banner variant="warning" title="Tháng bắt đầu sau tháng kết thúc" />}
      {report.isPending ? (
        <Skeleton className="h-96 w-full" />
      ) : report.error ? (
        <Banner variant="danger" title="Chưa tải được báo cáo feedback" detail={report.error.message} />
      ) : report.data.total.responses === 0 && report.data.completedWithoutFeedback.length === 0 ? (
        <Banner variant="info" title="Chưa có feedback trong khoảng này" />
      ) : (
        <ReportBody data={report.data} />
      )}
    </div>
  );
}

function ReportBody({ data }: { data: FeedbackReport }) {
  const { criteria, total } = data;
  return (
    <>
      <dl className="grid grid-cols-2 gap-3 rounded-md border border-rule bg-sheet p-4 sm:grid-cols-4 lg:grid-cols-6">
        <Stat label="Tour">{total.quotations}</Stat>
        <Stat label="Phản hồi">{total.responses}</Stat>
        <Stat label="Điểm chung">
          <Score value={total.overall} /> / 5
        </Stat>
        <Stat label="Giới thiệu">
          <Score value={total.averageRecommend} max={10} /> / 10
        </Stat>
        {criteria.map((c) => (
          <Stat key={c.code} label={c.name}>
            <Score value={total.averages[c.code] ?? null} />
          </Stat>
        ))}
      </dl>

      {total.responses > 0 && (
        <Tabs defaultValue="tour" className="gap-4">
          <TabsList variant="line" aria-label="Gom theo" className="h-9">
            <TabsTrigger value="tour" className="px-3">
              Tour
            </TabsTrigger>
            <TabsTrigger value="partner" className="px-3">
              Đối tác
            </TabsTrigger>
            <TabsTrigger value="month" className="px-3">
              Tháng
            </TabsTrigger>
            <TabsTrigger value="criteria" className="px-3">
              Tiêu chí
            </TabsTrigger>
          </TabsList>
          <TabsContent value="tour">
            <FeedbackScoreTable
              firstColumn="Tour"
              criteria={criteria}
              rows={data.byTour.map((t) => ({
                key: t.quotationId,
                label: (
                  <Link
                    className="font-medium text-primary-ink hover:underline"
                    to={`/quotes/${t.quotationId}/feedback`}
                  >
                    {t.tourName}
                  </Link>
                ),
                sub: `${t.partnerName} · kết thúc ${formatDate(t.endDate)}`,
                group: t,
              }))}
            />
          </TabsContent>
          <TabsContent value="partner">
            <FeedbackScoreTable
              firstColumn="Đối tác"
              criteria={criteria}
              rows={data.byPartner.map((p) => ({
                key: p.partnerAgentId,
                label: p.partnerName,
                quotations: p.quotations,
                group: p,
              }))}
            />
          </TabsContent>
          <TabsContent value="month">
            <FeedbackScoreTable
              firstColumn="Tháng"
              criteria={criteria}
              rows={data.byMonth.map((m) => ({
                key: m.month,
                label: monthLabel(m.month),
                quotations: m.quotations,
                group: m,
              }))}
            />
          </TabsContent>
          <TabsContent value="criteria">
            <FeedbackCriteriaTable rows={rankCriteria(data)} />
          </TabsContent>
        </Tabs>
      )}

      {data.completedWithoutFeedback.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-serif text-section text-ink">Đoàn hoàn tất không có feedback</h2>
          <div className="overflow-x-auto rounded-md border border-rule">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tour</TableHead>
                  <TableHead>Kết thúc</TableHead>
                  <TableHead>Lý do</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.completedWithoutFeedback.map((q) => (
                  <TableRow key={q.groupId}>
                    <TableCell>
                      <Link
                        className="font-medium text-primary-ink hover:underline"
                        to={`/quotes/${q.quotationId}`}
                      >
                        {q.tourName}
                      </Link>
                      <span className="block text-caption text-ink-3">{q.partnerName}</span>
                    </TableCell>
                    <TableCell className="tabular-nums">{formatDate(q.endDate)}</TableCell>
                    <TableCell className="whitespace-normal">{q.reason ?? '—'}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-sans text-label tracking-[0.06em] text-ink-3">{label.toUpperCase()}</dt>
      <dd className="text-body text-ink tabular-nums">{children}</dd>
    </div>
  );
}
