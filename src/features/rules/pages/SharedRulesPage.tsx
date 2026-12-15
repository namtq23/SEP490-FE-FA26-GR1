import { Plus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { EmptyState } from '@/components/common/EmptyState';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { today } from '@/lib/clock';
import { DEPARTMENT_LABELS, ROLE_LABELS } from '@/lib/labels';
import { useUsers } from '@/features/admin/hooks/use-admin';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { RuleEditorSheet } from '../components/editor/RuleEditorSheet';
import { RulesHeader } from '../components/RulesHeader';
import { SharedRuleDetail } from '../components/shared/SharedRuleDetail';
import { SharedRuleList, type SharedFilter } from '../components/shared/SharedRuleList';
import { useRuleLookup } from '../hooks/use-rule-lookup';
import { useDuplicateShared, useProposeShared, useSharedRules } from '../hooks/use-rules';
import type { SharedRule } from '../services/rule.types';
import { activeMarginFloor } from '../utils/pricing-context';

const FILTERS: SharedFilter[] = ['pending', 'approved', 'rejected', 'draft', 'all'];

/** S22 — Quy tắc dùng chung: Quản lý đề xuất; Tổng quản duyệt (hiệu lực) hoặc từ chối (lý do); bị từ chối → nhân bản. */
export function SharedRulesPage() {
  const { can, user } = usePermissions();
  const canApprove = can('shared_rules.approve');
  const canPropose = can('shared_rules.propose');
  const shared = useSharedRules();
  const users = useUsers(undefined, can('admin.view'));
  const lookup = useRuleLookup();
  const propose = useProposeShared();
  const duplicate = useDuplicateShared();
  const [params, setParams] = useSearchParams();
  const [editor, setEditor] = useState<{ open: boolean; rule?: SharedRule }>({ open: false });

  const rules = useMemo(() => shared.data ?? [], [shared.data]);
  const statusParam = params.get('status') as SharedFilter | null;
  const filter: SharedFilter =
    statusParam && FILTERS.includes(statusParam) ? statusParam : canApprove ? 'pending' : 'all';
  const visible = rules.filter((r) => filter === 'all' || r.status === filter);
  const selected = rules.find((r) => r.id === params.get('id')) ?? visible[0];
  const fallbackId = !params.get('id') ? visible[0]?.id : undefined;

  // Ghi lựa chọn mặc định lên URL để quy tắc vừa duyệt/từ chối vẫn được hiển thị (không nhảy mất khỏi bộ lọc).
  useEffect(() => {
    if (fallbackId)
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          next.set('id', fallbackId);
          return next;
        },
        { replace: true },
      );
  }, [fallbackId, setParams]);
  const activeFloor = activeMarginFloor(rules, today());

  const set = (patch: Record<string, string | null>) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
        return next;
      },
      { replace: true },
    );
  const userName = (id: string) => users.data?.data?.find((u) => u.id === id)?.name ?? '';
  const proposerTitle = (id: string) => {
    const u = users.data?.data?.find((x) => x.id === id);
    return u
      ? [ROLE_LABELS[u.role], u.department ? DEPARTMENT_LABELS[u.department] : null].filter(Boolean).join(' ')
      : '';
  };
  const mine = (r: SharedRule) => canPropose && r.proposedBy === user?.id;

  const createButton = canPropose && (
    <Button onClick={() => setEditor({ open: true })}>
      <Plus aria-hidden /> Đề xuất quy tắc
    </Button>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <RulesHeader
        action={createButton}
        description="Quy tắc áp cho mọi báo giá của công ty: Quản lý đề xuất, Tổng quản duyệt hoặc từ chối kèm lý do"
      />
      {shared.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được quy tắc dùng chung"
          detail={shared.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void shared.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : shared.isLoading ? (
        <Skeleton className="h-[560px] w-full" aria-label="Đang tải quy tắc dùng chung" />
      ) : rules.length === 0 ? (
        <EmptyState
          title="Chưa có quy tắc dùng chung nào."
          description={canPropose ? 'Đề xuất quy tắc để Tổng quản duyệt áp cho mọi báo giá.' : undefined}
          action={createButton || undefined}
        />
      ) : (
        <div className="grid min-h-[560px] overflow-hidden rounded-xl border border-rule bg-sheet shadow-card lg:grid-cols-[minmax(320px,2fr)_3fr]">
          <SharedRuleList
            rules={rules}
            filter={filter}
            onFilter={(f) => set({ status: f, id: null })}
            selectedId={selected?.id}
            onSelect={(id) => set({ id })}
            userName={userName}
            activeFloorId={activeFloor?.id}
          />
          {selected ? (
            <SharedRuleDetail
              rule={selected}
              lookup={lookup}
              userName={userName}
              proposerTitle={proposerTitle(selected.proposedBy)}
              isActiveFloor={activeFloor?.id === selected.id}
              canApprove={canApprove}
              canPropose={mine(selected)}
              onEdit={() => setEditor({ open: true, rule: selected })}
              onPropose={() => propose.mutate(selected.id)}
              onDuplicate={() =>
                duplicate.mutate(selected.id, { onSuccess: (copy) => set({ status: 'draft', id: copy.id }) })
              }
              busy={propose.isPending || duplicate.isPending}
            />
          ) : (
            <p className="p-6 text-table text-ink-3">Chọn một quy tắc ở danh sách bên trái.</p>
          )}
        </div>
      )}
      {canPropose && (
        <RuleEditorSheet
          mode="shared"
          open={editor.open}
          rule={editor.rule}
          lookup={lookup}
          onOpenChange={(open) => setEditor((s) => ({ ...s, open }))}
          onSaved={(id) => set({ status: null, id })}
        />
      )}
    </div>
  );
}
