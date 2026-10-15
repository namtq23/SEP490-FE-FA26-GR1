import { Plus, SlidersHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import type { BuilderActions } from '../../hooks/use-builder-actions';
import type { Quotation } from '../../services/quotation.types';
import { buildOptionDiff } from '../../utils/option-diff';
import { tiersOf, type TierRow } from '../../utils/pax-tiers';
import type { QuotationCalculation } from '../../utils/pricing.types';
import { nextOptionCode, optionNames } from '../../utils/tour-options';
import { OptionDiffTable } from './OptionDiffTable';
import { OptionHeader } from './OptionHeader';
import { PaxTierEditor } from './PaxTierEditor';
import { PaxTierTable } from './PaxTierTable';

interface OptionCompareTabProps {
  quote: Quotation;
  calculation: QuotationCalculation;
  floorPct: number | null;
  editable: boolean;
  actions: BuilderActions;
  tiers: { rows: TierRow[] | undefined; focPerPaying: number };
}

/** Tab "So sánh phương án" (CAP-22/23): bảng phương án theo ngày → dịch vụ + bảng bậc số khách. */
export function OptionCompareTab({
  quote,
  calculation,
  floorPct,
  editable,
  actions,
  tiers,
}: OptionCompareTabProps) {
  const [showSame, setShowSame] = useState(false);
  const [editTiers, setEditTiers] = useState(false);
  const diff = useMemo(() => buildOptionDiff(quote, calculation), [quote, calculation]);
  const names = optionNames(quote);
  const next = nextOptionCode(quote);

  return (
    <section aria-labelledby="compare-tab-title" className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-0 flex-1">
          <h2 id="compare-tab-title" className="sr-only">
            So sánh phương án
          </h2>
          <p className="text-caption text-ink-3">
            {diff.codes.length} phương án · {diff.diffCount} dòng khác nhau · đơn vị US$ · tổng tính theo{' '}
            {quote.pax} + {quote.groupFoc} FOC
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="show-same" checked={showSame} onCheckedChange={setShowSame} />
          <Label htmlFor="show-same" className="text-table">
            Hiện cả dòng giống nhau
          </Label>
        </div>
        {editable && next && (
          <Button variant="outline" onClick={() => void actions.createOption()}>
            <Plus aria-hidden /> Tạo phương án {next}
          </Button>
        )}
      </div>

      <OptionDiffTable
        quote={quote}
        diff={diff}
        options={calculation.options}
        showSame={showSame}
        floorPct={floorPct}
        header={(o) => (
          <OptionHeader
            key={`${o.code}-${quote.options.find((x) => x.code === o.code)?.name ?? ''}`}
            option={o}
            ownName={quote.options.find((x) => x.code === o.code)?.name}
            selected={o.code === quote.selectedOption}
            editable={editable}
            onSelect={(code) => void actions.selectOption(code)}
            onRename={(code, name) => void actions.renameOption(code, name)}
            onRemove={(code) => void actions.removeOption(code)}
          />
        )}
      />

      <section aria-labelledby="tier-title" className="flex flex-col gap-2">
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <h3 id="tier-title" className="font-serif text-body font-semibold">
              Giá theo bậc số khách
            </h3>
            <p className="text-caption text-ink-3">
              Giá bán/pax theo markup hiện tại, tính tại số khách trả tiền thấp nhất của bậc · 1 FOC /{' '}
              {tiers.focPerPaying} khách · xe đổi loại ghế theo Kho giá
            </p>
          </div>
          {editable && (
            <Button variant="outline" size="sm" onClick={() => setEditTiers(true)}>
              <SlidersHorizontal aria-hidden /> Sửa bậc
            </Button>
          )}
        </div>
        <PaxTierTable
          rows={tiers.rows}
          names={names}
          floorPct={floorPct}
          selected={quote.selectedOption}
          pax={quote.pax}
        />
      </section>
      <PaxTierEditor
        open={editTiers}
        onOpenChange={setEditTiers}
        tiers={tiersOf(quote)}
        focPerPaying={tiers.focPerPaying}
        onSave={(t, foc) => actions.setPaxTiers(t, foc)}
      />
    </section>
  );
}
