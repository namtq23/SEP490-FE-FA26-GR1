import { Plus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Banner } from '@/components/common/Banner';
import { DataTable } from '@/components/common/DataTable';
import { EmptyState } from '@/components/common/EmptyState';
import { useUrlFilters } from '@/components/common/FilterBar/use-url-filters';
import { Button } from '@/components/ui/button';
import { today } from '@/lib/clock';
import { useSuppliers } from '@/features/suppliers/hooks/use-suppliers';
import type { EditableRule } from '../components/editor/editor-config';
import { RuleEditorSheet } from '../components/editor/RuleEditorSheet';
import { DeleteRuleDialog } from '../components/list/DeleteRuleDialog';
import { ruleColumns } from '../components/list/rule-columns';
import { filterRules, RULE_FILTER_DEFAULTS } from '../components/list/rule-filter';
import { RuleFilters } from '../components/list/RuleFilters';
import { RulesHeader } from '../components/RulesHeader';
import { useRuleEditScope } from '../hooks/use-rule-edit-scope';
import { useRuleLookup } from '../hooks/use-rule-lookup';
import { useDeleteException, usePriceExceptions, useSetExceptionStatus } from '../hooks/use-rules';
import { EXCEPTION_RULE_KINDS, type PriceException } from '../services/rule.types';

/** S21 — Quy tắc giá › Ngoại lệ NCC: ngoại lệ thắng quy tắc chung cùng loại; quá hạn → Hết hạn. */
export function RuleExceptionsPage() {
  const scope = useRuleEditScope();
  const canEdit = scope.canEdit;
  const exceptions = usePriceExceptions();
  const suppliers = useSuppliers();
  const lookup = useRuleLookup();
  const setStatus = useSetExceptionStatus();
  const remove = useDeleteException();
  const [deleting, setDeleting] = useState<PriceException | null>(null);
  const { values, setFilter, clear, isFiltered } = useUrlFilters(RULE_FILTER_DEFAULTS);
  const [editor, setEditor] = useState<{ open: boolean; rule?: EditableRule; template?: EditableRule }>({
    open: false,
  });
  const now = today();

  const supplierOptions = useMemo(
    () =>
      (suppliers.data ?? [])
        .filter((s) => s.supplier.status === 'active')
        .map((s) => ({ id: s.supplier.id, name: s.supplier.name, type: s.supplier.type })),
    [suppliers.data],
  );
  const supplierName = useMemo(() => {
    const map = new Map((suppliers.data ?? []).map((s) => [s.supplier.id, s.supplier.name]));
    return (id: string) => map.get(id) ?? id;
  }, [suppliers.data]);

  const rows = useMemo(() => filterRules(exceptions.data, values, now), [exceptions.data, values, now]);
  const columns = useMemo(
    () =>
      ruleColumns({
        variant: 'exception',
        today: now,
        name: lookup.name,
        supplierName,
        canEdit,
        canEditRow: scope.canEditRule,
        canPropose: false,
        onToggle: (r, on) => setStatus.mutate({ id: r.id, status: on ? 'active' : 'paused' }),
        onEdit: (rule) => setEditor({ open: true, rule }),
        onDuplicate: (template) => setEditor({ open: true, template }),
        onPropose: () => undefined,
        onDelete: (r) => setDeleting(r as PriceException),
        showService: values.type === 'all',
      }),
    [now, lookup.name, supplierName, scope, canEdit, setStatus, values.type],
  );

  const createButton = canEdit && (
    <Button onClick={() => setEditor({ open: true })}>
      <Plus aria-hidden /> Tạo ngoại lệ
    </Button>
  );
  const total = exceptions.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-section-gap">
      <RulesHeader
        action={createButton}
        description="Ngoại lệ theo nhà cung cấp (căn cứ phụ lục HĐ) thắng quy tắc chung cùng loại trong thời gian hiệu lực"
      />
      {exceptions.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được ngoại lệ nhà cung cấp"
          detail={exceptions.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void exceptions.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : (
        <DataTable
          columns={columns}
          data={rows}
          isLoading={exceptions.isLoading}
          getRowId={(r) => r.id}
          onRowClick={(rule) => setEditor({ open: true, rule: rule as PriceException })}
          caption="Danh sách ngoại lệ nhà cung cấp"
          density="comfort"
          toolbar={
            <RuleFilters
              values={values}
              onChange={setFilter}
              isFiltered={isFiltered}
              onClear={clear}
              withExpired
              kinds={EXCEPTION_RULE_KINDS}
            />
          }
          empty={
            total === 0 ? (
              <EmptyState
                title="Chưa có ngoại lệ nhà cung cấp nào."
                description={
                  canEdit
                    ? 'Ngoại lệ ghi điều khoản riêng của một nhà cung cấp, vd early-bird −8%.'
                    : undefined
                }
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
        mode="exception"
        open={editor.open}
        rule={editor.rule}
        template={editor.template}
        readOnly={!canEdit || (!!editor.rule && !scope.canEditRule(editor.rule))}
        allowedServices={scope.serviceTypes}
        lookup={lookup}
        suppliers={supplierOptions}
        onOpenChange={(open) => setEditor((s) => ({ ...s, open }))}
      />
      <DeleteRuleDialog
        rule={deleting}
        noun="ngoại lệ"
        pending={remove.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSettled: () => setDeleting(null) })}
      />
    </div>
  );
}
