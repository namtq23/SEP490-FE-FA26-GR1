import type { ColumnDef } from '@tanstack/react-table';
import { ArrowDown, ArrowUp, Pencil } from 'lucide-react';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { useReorderFeedbackCriteria, useUpdateFeedbackCriterion } from '../../hooks/use-feedback-settings';
import type { FeedbackCriterion } from '../../services/feedback-settings.api';

/** Bảng tiêu chí theo thứ tự trên form: đổi thứ tự bằng mũi tên, bật/tắt bằng công tắc, sửa tên qua sheet. */
export function FeedbackCriteriaTable({
  criteria,
  canEdit,
  onEdit,
}: {
  criteria: FeedbackCriterion[];
  canEdit: boolean;
  onEdit: (c: FeedbackCriterion) => void;
}) {
  const update = useUpdateFeedbackCriterion();
  const reorder = useReorderFeedbackCriteria();
  const busy = update.isPending || reorder.isPending;
  const activeCount = criteria.filter((c) => c.isActive).length;

  const move = (index: number, delta: -1 | 1) => {
    const ids = criteria.map((c) => c.id);
    const [moved] = ids.splice(index, 1);
    ids.splice(index + delta, 0, moved!);
    reorder.mutate(ids);
  };

  // Thứ tự dòng = thứ tự trên form (đổi bằng mũi tên) → tắt sắp xếp theo cột.
  const columns: ColumnDef<FeedbackCriterion, unknown>[] = [
    {
      id: 'index',
      header: '#',
      enableSorting: false,
      meta: { align: 'right', headerAlign: 'right', className: 'w-12' },
      cell: ({ row }) => <span className="num">{row.index + 1}</span>,
    },
    {
      accessorKey: 'code',
      header: 'Mã',
      enableSorting: false,
      meta: { className: 'w-36' },
      cell: ({ row }) => <span className="font-mono text-mono text-ink-3">{row.original.code}</span>,
    },
    {
      accessorKey: 'nameVi',
      header: 'Tiếng Việt',
      enableSorting: false,
      cell: ({ row }) => <span className="font-semibold text-ink">{row.original.nameVi}</span>,
    },
    { accessorKey: 'nameEn', header: 'English', enableSorting: false },
    { accessorKey: 'nameZh', header: '中文', enableSorting: false },
    {
      id: 'active',
      header: 'Đang dùng',
      enableSorting: false,
      meta: { className: 'w-24' },
      cell: ({ row }) => {
        const c = row.original;
        return (
          <Switch
            checked={c.isActive}
            disabled={!canEdit || busy || (c.isActive && activeCount === 1)}
            onCheckedChange={(isActive) => update.mutate({ id: c.id, patch: { isActive } })}
            aria-label={`${c.isActive ? 'Tắt' : 'Bật'} tiêu chí ${c.nameVi}`}
          />
        );
      },
    },
  ];
  if (canEdit)
    columns.push({
      id: 'actions',
      header: 'Thao tác',
      enableSorting: false,
      meta: { align: 'right', headerAlign: 'right', className: 'w-32' },
      cell: ({ row }) => {
        const c = row.original;
        const i = row.index;
        return (
          <div className="inline-flex gap-1">
            <Button
              size="icon"
              variant="ghost"
              disabled={busy || i === 0}
              onClick={() => move(i, -1)}
              aria-label={`Đưa ${c.nameVi} lên`}
            >
              <ArrowUp aria-hidden />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              disabled={busy || i === criteria.length - 1}
              onClick={() => move(i, 1)}
              aria-label={`Đưa ${c.nameVi} xuống`}
            >
              <ArrowDown aria-hidden />
            </Button>
            <Button size="icon" variant="ghost" onClick={() => onEdit(c)} aria-label={`Sửa ${c.nameVi}`}>
              <Pencil aria-hidden />
            </Button>
          </div>
        );
      },
    });

  return (
    <DataTable
      columns={columns}
      data={criteria}
      getRowId={(c) => String(c.id)}
      caption="Tiêu chí feedback theo thứ tự trên form"
    />
  );
}
