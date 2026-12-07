import { ArrowDown, ArrowUp, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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

  return (
    <div className="overflow-x-auto rounded-md border border-rule">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-12 text-right">#</TableHead>
            <TableHead className="w-36">Mã</TableHead>
            <TableHead>Tiếng Việt</TableHead>
            <TableHead>English</TableHead>
            <TableHead>中文</TableHead>
            <TableHead className="w-24">Đang dùng</TableHead>
            {canEdit && <TableHead className="w-32 text-right">Thao tác</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {criteria.map((c, i) => (
            <TableRow key={c.id} className={c.isActive ? undefined : 'text-ink-3'}>
              <TableCell className="text-right tabular-nums">{i + 1}</TableCell>
              <TableCell className="font-mono text-mono">{c.code}</TableCell>
              <TableCell className="font-semibold">{c.nameVi}</TableCell>
              <TableCell>{c.nameEn}</TableCell>
              <TableCell>{c.nameZh}</TableCell>
              <TableCell>
                <Switch
                  checked={c.isActive}
                  disabled={!canEdit || busy || (c.isActive && activeCount === 1)}
                  onCheckedChange={(isActive) => update.mutate({ id: c.id, patch: { isActive } })}
                  aria-label={`${c.isActive ? 'Tắt' : 'Bật'} tiêu chí ${c.nameVi}`}
                />
              </TableCell>
              {canEdit && (
                <TableCell className="text-right">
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
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => onEdit(c)}
                      aria-label={`Sửa ${c.nameVi}`}
                    >
                      <Pencil aria-hidden />
                    </Button>
                  </div>
                </TableCell>
              )}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
