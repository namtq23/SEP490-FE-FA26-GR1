import type { Id, ISODateTime } from '@/types/common';
import type { OptionCode, Quotation, RateChoice } from '../services/quotation.types';
import { replaceWithChoice } from './swap';
import { MAX_OPTIONS, nextOptionCode, optionCodes, optionOf, slotOf } from './tour-options';

/** Thao tác phương án tour (thuần, trả bản mới) — dùng chung cho kho mock và test. */

export const OPTION_NAME_MAX = 40;

function ensureOption(quote: Quotation, code: OptionCode, name?: string): Quotation['options'] {
  const options = quote.options.some((o) => o.code === 'A')
    ? quote.options
    : [{ code: 'A' as const }, ...quote.options];
  if (options.some((o) => o.code === code)) {
    return name ? options.map((o) => (o.code === code ? { ...o, name } : o)) : options;
  }
  return [...options, { code, name }].sort((a, b) => a.code.localeCompare(b.code));
}

/**
 * "Thêm làm phương án": thêm lựa chọn `choice` vào phương án `target` ở cùng nhóm với dòng `baseId`.
 * Phương án đã có dòng riêng ở nhóm đó thì dòng đó bị thay. Trả về báo giá mới và id dòng mới.
 */
export function addOptionVariant(
  quote: Quotation,
  baseId: Id,
  choice: RateChoice,
  target: OptionCode,
  at: ISODateTime,
  newItemId: Id,
): { quote: Quotation; itemId: Id } {
  const base = quote.items.find((i) => i.id === baseId);
  if (!base) throw new Error('Không tìm thấy dòng báo giá');
  if (target === 'A') throw new Error('Phương án A là phương án gốc — dùng "Thay" để đổi dòng');
  if (!optionCodes(quote).includes(target) && optionCodes(quote).length >= MAX_OPTIONS) {
    throw new Error(`Tối đa ${MAX_OPTIONS} phương án`);
  }
  const slot = slotOf(base);
  const implicitNight = base.serviceType === 'hotel' && choice.serviceType === 'hotel' && !base.slotId;
  const item = replaceWithChoice(
    {
      ...base,
      id: newItemId,
      option: target,
      slotId: implicitNight ? undefined : slot,
      sortOrder: quote.items.reduce((m, i) => Math.max(m, i.sortOrder), 0) + 1,
    },
    choice,
    at,
  );
  const replaced = new Set(
    quote.items.filter((i) => slotOf(i) === slot && optionOf(i) === target).map((i) => i.id),
  );
  return {
    itemId: newItemId,
    quote: {
      ...quote,
      items: [...quote.items.filter((i) => !replaced.has(i.id)), item],
      ruleDecisions: quote.ruleDecisions.filter((d) => !replaced.has(d.itemId)),
      options: ensureOption(quote, target),
    },
  };
}

/** Tạo phương án trống (giống A) để thêm lựa chọn sau; null khi đã đủ 3. */
export function createOption(quote: Quotation, name?: string): Quotation | null {
  const code = nextOptionCode(quote);
  return code ? { ...quote, options: ensureOption(quote, code, name?.trim() || undefined) } : null;
}

export function renameOption(quote: Quotation, code: OptionCode, name: string): Quotation {
  const trimmed = name.trim().slice(0, OPTION_NAME_MAX);
  const options = ensureOption(quote, code).map((o) =>
    o.code === code ? { ...o, name: trimmed || undefined } : o,
  );
  return { ...quote, options };
}

/** Xoá phương án B/C cùng các dòng riêng của nó; đang chọn thì về A. */
export function removeOption(quote: Quotation, code: OptionCode): Quotation {
  if (code === 'A') throw new Error('Không xoá được phương án A');
  const removed = new Set(quote.items.filter((i) => optionOf(i) === code).map((i) => i.id));
  return {
    ...quote,
    items: quote.items.filter((i) => !removed.has(i.id)),
    ruleDecisions: quote.ruleDecisions.filter((d) => !removed.has(d.itemId)),
    options: quote.options.filter((o) => o.code !== code),
    selectedOption: quote.selectedOption === code ? 'A' : quote.selectedOption,
  };
}
