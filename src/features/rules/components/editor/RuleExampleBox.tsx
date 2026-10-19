import { ArrowRight } from 'lucide-react';
import { useMemo } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { formatMoney, formatPercent } from '@/lib/format';
import type { RuleSample } from '../../services/rule-sample.types';
import {
  pickExample,
  SAMPLE_UNIT_NOUN,
  type ExampleLookup,
  type RuleExample,
} from '../../utils/rule-example';
import { exampleDateText } from '../../utils/rule-example-text';
import { ruleFormSchema, toRuleLike, type RuleFormValues } from './rule-form';

interface RuleExampleBoxProps {
  values: RuleFormValues;
  samples: RuleSample[];
  lookup: ExampleLookup;
}

function Body({ example }: { example: RuleExample }) {
  const s = example.sample;
  const unit = `/${SAMPLE_UNIT_NOUN[s.serviceType]}`;
  return (
    <>
      <p className="text-table text-ink">
        {s.supplierName} · {s.serviceName}
        {example.date && `, ${exampleDateText(s.serviceType, example.date)}`}
      </p>
      {!example.applies ? (
        <p className="text-table text-ink-3">{example.reason}</p>
      ) : example.beforeUsd !== undefined && example.afterUsd !== undefined ? (
        <p className="flex flex-wrap items-baseline justify-end gap-2" aria-live="polite">
          {example.note && <span className="mr-auto text-caption text-ink-3">{example.note}</span>}
          <MoneyText
            value={example.beforeUsd}
            currency="USD"
            hideSymbol
            className="text-body font-semibold text-ink-2"
          />
          <ArrowRight aria-label="thành" className="size-4 self-center text-ink-3" />
          <MoneyText
            value={example.afterUsd}
            currency="USD"
            unit={example.note?.includes('miễn') ? '' : unit}
            className="text-section font-semibold text-primary-ink"
          />
        </p>
      ) : (
        <p className="text-table text-ink-2">{example.note}</p>
      )}
    </>
  );
}

/** Ô "Ví dụ": tính trước/sau trên một dòng mẫu bằng cùng bộ xét điều kiện với báo giá. */
export function RuleExampleBox({ values, samples, lookup }: RuleExampleBoxProps) {
  const result = useMemo(() => {
    const parsed = ruleFormSchema.safeParse(values);
    if (!parsed.success) return { state: 'invalid' as const };
    const rule = toRuleLike(values);
    if (rule.kind === 'margin_floor') return { state: 'floor' as const, pct: rule.value.amount };
    const example = pickExample(rule, samples, lookup);
    return example ? { state: 'ok' as const, example } : { state: 'none' as const };
  }, [values, samples, lookup]);

  return (
    <section
      aria-label="Ví dụ"
      className="grid gap-1.5 rounded-md border border-rule-strong bg-sheet-2 px-4 py-3"
    >
      <h3 className="text-label text-ink-3 uppercase">Ví dụ</h3>
      {result.state === 'invalid' && <p className="text-table text-ink-3">Chưa đủ điều kiện để tính ví dụ</p>}
      {result.state === 'none' && (
        <p className="text-table text-ink-3">Chưa có dòng mẫu cùng loại dịch vụ để tính</p>
      )}
      {result.state === 'floor' && (
        <p className="text-table text-ink">
          Báo giá doanh thu {formatMoney(10_000, 'USD')} cần lãi gộp tối thiểu{' '}
          <strong className="font-semibold">{formatMoney(result.pct * 100, 'USD')}</strong> (
          {formatPercent(result.pct, 0)}
          ); thấp hơn → cảnh báo "dưới sàn" trong báo giá.
        </p>
      )}
      {result.state === 'ok' && <Body example={result.example} />}
    </section>
  );
}
