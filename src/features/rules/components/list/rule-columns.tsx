import type { ColumnDef } from '@tanstack/react-table';
import { Copy, Pencil, Send } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RULE_KIND_LABELS, type PriceException, type PriceRule } from '../../services/rule.types';
import { ruleValueText, serviceTypesText, validityText, type CatalogName } from '../../utils/rule-format';
import { ConditionsText } from '../shared/ConditionsText';
import { exceptionDisplayStatus } from '../../utils/rule-validation';
import { RuleSwitch } from './RuleSwitch';

type Row = PriceRule | PriceException;

export interface RuleColumnOptions {
  variant: 'rule' | 'exception';
  today: string;
  name: CatalogName;
  supplierName?: (id: string) => string;
  canEdit: boolean;
  canPropose: boolean;
  onToggle: (row: Row, on: boolean) => void;
  onEdit: (row: Row) => void;
  onDuplicate: (row: Row) => void;
  onPropose: (row: Row) => void;
}

const statusOf = (row: Row, today: string) =>
  'supplierId' in row ? exceptionDisplayStatus(row, today) : row.status;

/** Cột bảng Quy tắc / Ngoại lệ NCC (S21 bản gọn): Bật · Tên + tóm tắt · Loại · Giá trị · Hiệu lực · Trạng thái · ⋯. */
export function ruleColumns(o: RuleColumnOptions): ColumnDef<Row, unknown>[] {
  const cols: ColumnDef<Row, unknown>[] = [];
  if (o.canEdit) {
    cols.push({
      id: 'enabled',
      header: 'Bật',
      meta: { className: 'w-14' },
      cell: ({ row }) => (
        <RuleSwitch
          name={row.original.name}
          status={statusOf(row.original, o.today)}
          onChange={(on) => o.onToggle(row.original, on)}
        />
      ),
    });
  }
  cols.push(
    {
      accessorKey: 'name',
      header: o.variant === 'rule' ? 'Tên quy tắc' : 'Ngoại lệ',
      cell: ({ row }) => (
        <div className="min-w-64 py-1.5">
          <div className="font-semibold text-ink">{row.original.name}</div>
          <div className="text-caption text-ink-3">
            <span className="font-mono">{row.original.code}</span> ·{' '}
            {serviceTypesText(row.original.serviceTypes)} ·{' '}
            <ConditionsText conditions={row.original.conditions} name={o.name} />
          </div>
        </div>
      ),
    },
    { id: 'kind', header: 'Loại', accessorFn: (r) => RULE_KIND_LABELS[r.kind] },
  );
  if (o.variant === 'exception') {
    cols.push({
      id: 'supplier',
      header: 'Nhà cung cấp',
      accessorFn: (r) => ('supplierId' in r ? (o.supplierName?.(r.supplierId) ?? r.supplierId) : ''),
      cell: ({ row, getValue }) => (
        <div>
          <div>{getValue<string>()}</div>
          {'documentRef' in row.original && row.original.documentRef && (
            <div className="text-caption text-ink-3">{row.original.documentRef}</div>
          )}
        </div>
      ),
    });
  }
  cols.push(
    {
      id: 'value',
      header: 'Giá trị',
      meta: { align: 'right' },
      accessorFn: (r) => r.value.amount,
      cell: ({ row }) => (
        <span className="num font-semibold whitespace-nowrap">{ruleValueText(row.original)}</span>
      ),
    },
    {
      accessorKey: 'validFrom',
      header: 'Hiệu lực',
      cell: ({ row }) => (
        <span className="num whitespace-nowrap text-ink-2">{validityText(row.original)}</span>
      ),
    },
    {
      id: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => <StatusBadge entity="rule" status={statusOf(row.original, o.today)} />,
    },
    {
      id: 'actions',
      header: () => <span className="sr-only">Thao tác</span>,
      meta: { align: 'right', className: 'w-10' },
      cell: ({ row }) => {
        const r = row.original;
        const expired = statusOf(r, o.today) === 'expired';
        return (
          <RowMenu
            label={`Thao tác cho ${r.name}`}
            items={[
              {
                key: 'edit',
                label: expired ? 'Sửa hiệu lực' : 'Sửa',
                icon: Pencil,
                onSelect: () => o.onEdit(r),
                hidden: !o.canEdit,
              },
              {
                key: 'copy',
                label: 'Nhân bản',
                icon: Copy,
                onSelect: () => o.onDuplicate(r),
                hidden: !o.canEdit,
              },
              {
                key: 'propose',
                label: 'Đề xuất dùng chung',
                icon: Send,
                onSelect: () => o.onPropose(r),
                hidden: !o.canPropose || o.variant === 'exception',
              },
            ]}
          />
        );
      },
    },
  );
  return cols;
}
