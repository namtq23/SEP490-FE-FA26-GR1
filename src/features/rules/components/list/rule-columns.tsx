import type { ColumnDef } from '@tanstack/react-table';
import { Copy, Pencil, Send, Trash2 } from 'lucide-react';
import { RowMenu } from '@/components/common/RowMenu';
import { StatusBadge } from '@/components/common/StatusBadge';
import { RULE_KIND_LABELS, type PriceException, type PriceRule } from '../../services/rule.types';
import { ruleValueText, serviceTypesText, validityText, type CatalogName } from '../../utils/rule-format';
import { ConditionsText } from '../shared/ConditionsText';
import { ruleDisplayStatus } from '../../utils/rule-validation';
import { RuleSwitch } from './RuleSwitch';

type Row = PriceRule | PriceException;

export interface RuleColumnOptions {
  variant: 'rule' | 'exception';
  today: string;
  name: CatalogName;
  supplierName?: (id: string) => string;
  canEdit: boolean;
  /** Quản lý chỉ sửa quy tắc thuộc bộ phận mình; mặc định = canEdit. */
  canEditRow?: (row: Row) => boolean;
  canPropose: boolean;
  onToggle: (row: Row, on: boolean) => void;
  onEdit: (row: Row) => void;
  onDuplicate: (row: Row) => void;
  onPropose: (row: Row) => void;
  onDelete: (row: Row) => void;
  /** Hiện loại dịch vụ ở dòng phụ — tắt khi bộ lọc đã chọn đúng một loại (khỏi lặp trên mọi dòng). */
  showService?: boolean;
}

const statusOf = (row: Row, today: string) => ruleDisplayStatus(row, today);

const STATE_NOTE = { paused: 'Tạm tắt', expired: 'Hết hạn' } as const;

/**
 * Cột bảng Quy tắc / Ngoại lệ NCC (bản gọn): Bật · Quy tắc (tên + điều kiện · mã) · Giá trị (kèm loại) · Hiệu lực · ⋯.
 * Công tắc đã thể hiện bật/tắt nên không còn cột Trạng thái; "Tạm tắt"/"Hết hạn" ghi ngay cạnh tên.
 * Người chỉ xem (không có công tắc) vẫn có cột Trạng thái.
 */
export function ruleColumns(o: RuleColumnOptions): ColumnDef<Row, unknown>[] {
  const cols: ColumnDef<Row, unknown>[] = [];
  const editable = (r: Row) => o.canEdit && (o.canEditRow?.(r) ?? true);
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
          locked={!editable(row.original)}
        />
      ),
    });
  }
  cols.push({
    accessorKey: 'name',
    header: o.variant === 'rule' ? 'Quy tắc' : 'Ngoại lệ',
    cell: ({ row }) => {
      const r = row.original;
      const status = statusOf(r, o.today);
      const off = status !== 'active';
      return (
        <div className="min-w-64">
          <div className="flex items-baseline gap-2">
            <span className={off ? 'font-medium text-ink-2' : 'font-medium text-ink'}>{r.name}</span>
            {o.canEdit && off && <span className="text-caption text-ink-3">· {STATE_NOTE[status]}</span>}
          </div>
          <div className="text-caption text-ink-3">
            {o.showService !== false && `${serviceTypesText(r.serviceTypes)} · `}
            <ConditionsText conditions={r.conditions} name={o.name} />
            {' · '}
            {r.code}
          </div>
        </div>
      );
    },
  });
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
        <span className="whitespace-nowrap">
          <span className="text-caption text-ink-3">{RULE_KIND_LABELS[row.original.kind]}</span>{' '}
          <span className="num font-semibold text-ink">{ruleValueText(row.original)}</span>
        </span>
      ),
    },
    {
      accessorKey: 'validFrom',
      header: 'Hiệu lực',
      cell: ({ row }) => (
        <span className="num whitespace-nowrap text-ink-2">{validityText(row.original)}</span>
      ),
    },
  );
  if (!o.canEdit) {
    cols.push({
      id: 'status',
      header: 'Trạng thái',
      cell: ({ row }) => <StatusBadge entity="rule" status={statusOf(row.original, o.today)} />,
    });
  }
  cols.push({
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
              hidden: !editable(r),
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
              hidden: !o.canPropose || o.variant === 'exception' || !editable(r),
            },
            {
              key: 'delete',
              label: 'Xoá',
              icon: Trash2,
              onSelect: () => o.onDelete(r),
              hidden: !editable(r),
              destructive: true,
              separatorBefore: true,
            },
          ]}
        />
      );
    },
  });
  return cols;
}
