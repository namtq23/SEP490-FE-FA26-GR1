import { FilePlus2, Pencil, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatDateRange } from '@/lib/format';
import { useContractKinds } from '@/features/settings/hooks/use-catalog';
import { useAddenda, useDeleteAddendum } from '../../hooks/use-suppliers';
import { contractKindLabel, type ContractAddendum } from '../../services/contract.types';
import type { ContractView } from '../../services/supplier-view.types';
import { AddendumSheet } from './AddendumSheet';

interface AddendaPanelProps {
  contract: ContractView;
  canEdit: boolean;
  canSheets: boolean;
  supplierId: string;
}

/**
 * Phụ lục của một HĐ nguyên tắc (BE-PRC-29): mỗi đợt NCC chào giá ưu đãi là một phụ lục gắn thẳng vào
 * HĐ, chia version — bản mới nhất là "Đang áp dụng", bản cũ gắn "Đã thay thế bởi v…" để đối chiếu.
 */
export function AddendaPanel({ contract, canEdit, canSheets, supplierId }: AddendaPanelProps) {
  const addenda = useAddenda(contract.id);
  const kinds = useContractKinds().data;
  const remove = useDeleteAddendum();
  const [sheet, setSheet] = useState<{ open: boolean; addendum?: ContractAddendum }>({ open: false });
  const [deleting, setDeleting] = useState<ContractAddendum | null>(null);
  const rows = addenda.data ?? [];
  const byId = new Map(rows.map((a) => [a.id, a]));

  const addButton = canEdit && (
    <Button size="sm" onClick={() => setSheet({ open: true })}>
      <FilePlus2 aria-hidden /> Thêm phụ lục offer
    </Button>
  );

  return (
    <section
      aria-labelledby={`addenda-${contract.id}`}
      className="flex flex-col gap-3 rounded-md border border-rule bg-sheet-2 p-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id={`addenda-${contract.id}`} className="font-serif text-section text-ink">
            Phụ lục của {contract.code}
          </h3>
          <p className="text-caption text-ink-3">
            HĐ nguyên tắc ký khung một lần · mỗi đợt NCC chào giá ưu đãi là một phụ lục, chia version để
            so sánh
          </p>
        </div>
        {addButton}
      </div>
      {rows.length === 0 ? (
        <EmptyState
          title="Chưa có phụ lục"
          description="Khi khách sạn gửi offer giá ưu đãi cho một khoảng thời gian, thêm phụ lục thay vì tạo HĐ mới."
          action={addButton || undefined}
        />
      ) : (
        <ul className="flex flex-col divide-y divide-rule">
          {rows.map((a) => {
            const superseded = a.supersededBy ? byId.get(a.supersededBy) : undefined;
            return (
              <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2 text-table">
                <span className="font-mono text-mono text-ink">{a.number}</span>
                <Badge variant={a.supersededBy ? 'muted' : 'info'}>v{a.version}</Badge>
                <span className="text-ink-2">{contractKindLabel(kinds, a.kind)}</span>
                <span className="text-ink-2 tabular-nums">{formatDateRange(a.validFrom, a.validTo)}</span>
                {a.supersededBy ? (
                  <span className="text-caption text-ink-3">
                    Đã thay thế{superseded ? ` bởi ${superseded.number} (v${superseded.version})` : ''}
                  </span>
                ) : (
                  a.status && <StatusBadge entity="contract" status={a.status} />
                )}
                <span className="text-caption text-ink-3">{a.priceCount ?? 0} bảng giá</span>
                {a.note && <span className="w-full text-caption text-ink-3">{a.note}</span>}
                <span className="ml-auto inline-flex items-center gap-1">
                  {canSheets && !a.supersededBy && (
                    <Button asChild variant="outline" size="sm">
                      <Link
                        to={`/price-sheets/new?supplierId=${supplierId}&contractId=${contract.id}&addendumId=${a.id}`}
                      >
                        Tạo bảng giá
                      </Link>
                    </Button>
                  )}
                  {canEdit && (
                    <>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Sửa phụ lục ${a.number}`}
                        onClick={() => setSheet({ open: true, addendum: a })}
                      >
                        <Pencil aria-hidden className="size-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Xoá phụ lục ${a.number}`}
                        disabled={(a.priceCount ?? 0) > 0}
                        onClick={() => setDeleting(a)}
                      >
                        <Trash2 aria-hidden className="size-3.5" />
                      </Button>
                    </>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {canEdit && (
        <AddendumSheet
          open={sheet.open}
          addendum={sheet.addendum}
          contract={contract}
          existingCount={rows.length}
          onOpenChange={(open) => setSheet((s) => ({ ...s, open }))}
        />
      )}
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Xoá phụ lục ${deleting?.number ?? ''}?`}
        description="Phụ lục chưa có bảng giá nào. Xoá xong không khôi phục được."
        confirmLabel="Xoá phụ lục"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </section>
  );
}
