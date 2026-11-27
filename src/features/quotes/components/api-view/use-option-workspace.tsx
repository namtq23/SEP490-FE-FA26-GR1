import { useState } from 'react';
import { toast } from 'sonner';
import { GitFork, Link2, MinusCircle } from 'lucide-react';
import type { RowMenuItem } from '@/components/common/RowMenu';
import { cn } from '@/lib/utils';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import type { QuotationCommand } from '../../services/quotation-workspace.api';
import type { Quotation, QuotationItem } from '../../services/quotation.types';
import { forkMemberships, itemScope, optionByCode, selectedOptionCode } from '../../utils/option-scope';
import { optionTone } from './option-tone';

export type OptionScopeMode = 'active' | 'all';

/**
 * #176 — phương án đang sửa (tách khỏi phương án "chọn vào tổng"), tab So sánh, phạm vi thêm dịch vụ
 * và các thao tác theo phương án trên từng dòng. Mọi thay đổi vẫn lưu ngay lên máy chủ.
 */
export function useOptionWorkspace(
  detail: BackendQuotationDetail,
  act: (command: QuotationCommand) => Promise<Quotation>,
  showItem: (id: string) => void,
) {
  const [picked, setPicked] = useState<string | undefined>();
  const [comparing, setComparing] = useState(false);
  const [mode, setMode] = useState<OptionScopeMode>('active');
  const [busy, setBusy] = useState(false);
  const multi = detail.options.length > 1;
  // Phương án vừa xoá / đổi phiên bản → quay về phương án đang chọn vào tổng.
  const activeCode = optionByCode(detail, picked)?.code ?? selectedOptionCode(detail);
  const active = optionByCode(detail, activeCode);

  const targetOptionIds = () => (mode === 'all' || !active ? detail.options.map((o) => o.id) : [active.id]);

  const sequence = async (label: string, steps: () => Promise<void>) => {
    setBusy(true);
    try {
      await steps();
      toast.success(label);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Chưa lưu được thay đổi phương án.');
    } finally {
      setBusy(false);
    }
  };

  /** Dòng chung → bản sao chỉ thuộc phương án đang sửa; phương án khác giữ dòng gốc. */
  const fork = (itemId: number) =>
    sequence(`Đã tách dòng riêng cho phương án ${activeCode}`, async () => {
      const before = new Set(detail.items.map((i) => i.id));
      let latest = (await act({ kind: 'duplicate', itemId })).apiDetail!;
      const newId = latest.items.find((i) => !before.has(i.id))?.id;
      if (!newId) throw new Error('Không tìm thấy dòng vừa tách.');
      for (const change of forkMemberships(latest.options, activeCode!, itemId, newId))
        latest = (await act({ kind: 'optionItems', ...change })).apiDetail!;
      showItem(String(newId));
    });

  const leave = (itemId: number) =>
    sequence(`Đã bỏ dòng khỏi phương án ${activeCode}`, async () => {
      await act({
        kind: 'optionItems',
        optionId: active!.id,
        itemIds: active!.itemIds.filter((id) => id !== itemId),
      });
    });

  const share = (itemId: number) =>
    sequence('Đã dùng chung dòng cho mọi phương án', async () => {
      for (const o of detail.options)
        if (!o.itemIds.includes(itemId))
          await act({ kind: 'optionItems', optionId: o.id, itemIds: [...o.itemIds, itemId] });
    });

  const rawId = (item: QuotationItem) => item.apiItemId ?? Number(String(item.id).split('@')[0]);

  const rowTag = (item: QuotationItem) => {
    if (!multi || !activeCode) return null;
    const scope = itemScope(detail, rawId(item), activeCode);
    if (scope.kind === 'shared')
      return (
        <span
          className="shrink-0 rounded border border-rule bg-sheet-2 px-1 text-caption text-ink-3"
          title="Dòng thuộc mọi phương án: sửa ở đây sẽ đổi ở mọi phương án. Muốn sửa riêng, chọn ⋯ › Tách riêng."
        >
          Chung
        </span>
      );
    const codes = scope.kind === 'own' ? [scope.code] : scope.codes;
    return (
      <span
        className={cn('shrink-0 rounded px-1 text-caption font-semibold', optionTone(activeCode).chip)}
        title={`Dòng chỉ thuộc phương án ${codes.join(', ')}`}
      >
        {scope.kind === 'own' ? `Riêng ${scope.code}` : codes.join(' + ')}
      </span>
    );
  };

  const rowActions = (item: QuotationItem): RowMenuItem[] => {
    if (!multi || !activeCode || !active) return [];
    const id = rawId(item);
    const scope = itemScope(detail, id, activeCode);
    const disabled = busy;
    if (scope.kind === 'own')
      return [
        {
          key: 'share',
          label: 'Dùng chung cho mọi phương án',
          icon: Link2,
          disabled,
          onSelect: () => void share(id),
        },
      ];
    return [
      {
        key: 'fork',
        label: `Tách riêng để sửa cho phương án ${activeCode}`,
        icon: GitFork,
        disabled,
        onSelect: () => void fork(id),
      },
      {
        key: 'leave',
        label: `Bỏ khỏi phương án ${activeCode}`,
        icon: MinusCircle,
        disabled,
        onSelect: () => void leave(id),
      },
    ];
  };

  return {
    multi,
    activeCode,
    active,
    comparing: comparing && multi,
    mode,
    busy,
    setMode,
    open: (code: string) => {
      setPicked(code);
      setComparing(false);
    },
    compare: () => setComparing(true),
    targetOptionIds,
    rowTag,
    rowActions,
  };
}
