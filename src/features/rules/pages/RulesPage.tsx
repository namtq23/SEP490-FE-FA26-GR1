import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { Button } from '@/components/ui/button';
import { today } from '@/lib/clock';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { EditableRule } from '../components/editor/editor-config';
import { RuleEditorSheet } from '../components/editor/RuleEditorSheet';
import { DeleteRuleDialog } from '../components/list/DeleteRuleDialog';
import { ruleColumns } from '../components/list/rule-columns';
import { filterRules, RULE_FILTER_DEFAULTS } from '../components/list/rule-filter';
import { RuleFilters } from '../components/list/RuleFilters';
import { RulesHeader } from '../components/RulesHeader';
import { useProposeFromRule } from '../hooks/use-propose-from-rule';
import { useRuleEditScope } from '../hooks/use-rule-edit-scope';
import { useRuleLookup } from '../hooks/use-rule-lookup';
import { useDeleteRule, usePriceRules, useSetRuleStatus } from '../hooks/use-rules';
import type { PriceRule } from '../services/rule.types';

interface EditorState {
  open: boolean;
  rule?: EditableRule;
  template?: EditableRule;
}

/** S21 — Quy tắc giá › Quy tắc: bảng có Switch bật/tắt, trình sửa quy tắc (Sheet 720px). */
export function RulesPage() {
  const { can } = usePermissions();
  const scope = useRuleEditScope();
  const canEdit = scope.canEdit;
  const rules = usePriceRules();
  const lookup = useRuleLookup();
  const setStatus = useSetRuleStatus();
  const propose = useProposeFromRule();
  const remove = useDeleteRule();
  const [deleting, setDeleting] = useState<PriceRule | null>(null);
  const { values, setFilter, clear, isFiltered } = useUrlFilters(RULE_FILTER_DEFAULTS);
  const [editor, setEditor] = useState<EditorState>({ open: false });
  const now = today();

  const rows = useMemo(() => filterRules(rules.data, values, now), [rules.data, values, now]);
  const columns = useMemo(
    () =>
      ruleColumns({
        variant: 'rule',
        today: now,
        name: lookup.name,
        canEdit,
        canEditRow: scope.canEditRule,
        canPropose: can('shared_rules.propose'),
        onToggle: (r, on) => setStatus.mutate({ id: r.id, status: on ? 'active' : 'paused' }),
        onEdit: (rule) => setEditor({ open: true, rule }),
        onDuplicate: (template) => setEditor({ open: true, template }),
        onPropose: propose,
        onDelete: (r) => setDeleting(r as PriceRule),
        showService: values.type === 'all',
      }),
    [now, lookup.name, scope, canEdit, can, setStatus, propose, values.type],
  );

  const createButton = canEdit && (
    <Button onClick={() => setEditor({ open: true })}>
      <Plus aria-hidden /> Tạo quy tắc
    </Button>
  );
  const total = rules.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-section-gap">
      <RulesHeader action={createButton} description={canEdit ? undefined : 'Chỉ xem'} />
      {rules.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được quy tắc giá"
          detail={rules.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void rules.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={rules.isLoading}
          getRowId={(r) => r.id}
          onRowClick={(rule) => setEditor({ open: true, rule: rule as PriceRule })}
          caption="Danh sách quy tắc giá"
          density="comfort"
          toolbar={
            <RuleFilters values={values} onChange={setFilter} isFiltered={isFiltered} onClear={clear} />
          }
          empty={
            total === 0 ? (
              <EmptyState
                title="Chưa có quy tắc nào."
                description={canEdit ? 'Tạo quy tắc để báo giá tự sinh phụ thu, giảm giá, FOC.' : undefined}
                action={createButton || undefined}
              />
            ) : (
              <EmptyState
                title="Không có kết quả với bộ lọc này"
                action={
                  <Button variant="outline" onClick={clear}>
                    Xoá lọc
                  </Button>
                }
              />
            )
          }
        />
      )}
      <RuleEditorSheet
        mode="rule"
        open={editor.open}
        rule={editor.rule}
        template={editor.template}
        readOnly={!canEdit || (!!editor.rule && !scope.canEditRule(editor.rule))}
        allowedServices={scope.serviceTypes}
        lookup={lookup}
        onOpenChange={(open) => setEditor((s) => ({ ...s, open }))}
      />
      <DeleteRuleDialog
        rule={deleting}
        noun="quy tắc"
        pending={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
      />
    </div>
  );
}
