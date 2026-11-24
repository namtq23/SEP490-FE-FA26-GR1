import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { formatDate, formatNumber } from '@/lib/format';
import type { SurveyRow } from '../services/survey.service';
import { ScoreDelta } from './ScoreDelta';

const columns: ColumnDef<SurveyRow, unknown>[] = [
  {
    id: 'date',
    header: 'Ngày khảo sát',
    accessorFn: (r) => r.survey.surveyDate,
    cell: ({ getValue }) => <span className="tabular-nums">{formatDate(getValue<string>())}</span>,
  },
  { id: 'surveyor', header: 'Người khảo sát', accessorFn: (r) => r.surveyorName },
  {
    id: 'score',
    header: 'Điểm',
    meta: { align: 'right' },
    accessorFn: (r) => r.score ?? -1,
    cell: ({ row }) => (
      <span className="font-semibold tabular-nums">
        {row.original.score === null ? '—' : formatNumber(row.original.score, 2)}
      </span>
    ),
  },
  {
    id: 'verdict',
    header: 'Kết luận',
    accessorFn: (r) => r.verdict ?? '',
    cell: ({ row }) =>
      row.original.verdict && row.original.survey.status !== 'draft' ? (
        <StatusBadge entity="surveyVerdict" status={row.original.verdict} />
      ) : (
        <span className="text-ink-3">—</span>
      ),
  },
  {
    id: 'delta',
    header: 'So với lần trước',
    enableSorting: false,
    cell: ({ row }) => <ScoreDelta delta={row.original.delta} decimals={2} />,
  },
  {
    id: 'status',
    header: 'Trạng thái',
    accessorFn: (r) => r.survey.status,
    cell: ({ row }) => <StatusBadge entity="survey" status={row.original.survey.status} />,
  },
];

interface SupplierSurveysTabProps {
  supplierId: string;
  rows: SurveyRow[] | undefined;
  isLoading: boolean;
  /** Nhân viên giá Lưu trú: "Tạo phiếu". */
  canCreate: boolean;
}

/** Tab Khảo sát của NCC khách sạn: các lần khảo sát (ngày, người, điểm, kết luận, ▲▼), mới nhất trước. */
export function SupplierSurveysTab({ supplierId, rows, isLoading, canCreate }: SupplierSurveysTabProps) {
  const navigate = useNavigate();
  const newLink = `/suppliers/${supplierId}/surveys/new`;
  return (
    <section aria-labelledby="surveys-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="surveys-title" className="font-serif text-section text-ink">
            Lịch sử khảo sát & Đánh giá
          </h2>
          <p className="text-caption text-ink-3">
            Ghi nhận trải nghiệm và điểm đánh giá theo thời gian · ≥ 4 khuyến nghị · 3–3,99 có điều kiện · &lt; 3 không khuyến nghị
          </p>
        </div>
        {canCreate && (
          <Button asChild>
            <Link to={newLink}>
              <Plus aria-hidden />
              Tạo phiếu
            </Link>
          </Button>
        )}
      </div>
      <DataTable
        caption="Lịch sử khảo sát"
        columns={columns}
        data={rows}
        isLoading={isLoading}
        getRowId={(r) => r.survey.id}
        onRowClick={(r) => navigate(`/suppliers/${supplierId}/surveys/${r.survey.id}`)}
        empty={
          <EmptyState
            title="Chưa khảo sát lần nào"
            action={
              canCreate && (
                <Button asChild>
                  <Link to={newLink}>Tạo phiếu</Link>
                </Button>
              )
            }
          />
        }
      />
    </section>
  );
}
