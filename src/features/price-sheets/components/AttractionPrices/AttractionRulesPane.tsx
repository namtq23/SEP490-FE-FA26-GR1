import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useRegions, useSeasons, useSegments } from '@/features/settings/hooks/use-catalog';
import { ConditionsText } from '@/features/rules/components/shared/ConditionsText';
import { RULE_KIND_LABELS } from '@/features/rules/services/rule.types';
import { catalogNames, ruleValueText, validityText } from '@/features/rules/utils/rule-format';
import { attractionPricesApi } from '../../services/attraction-prices.api';
import { visaPricesApi } from '../../services/visa-prices.api';
import type { AttractionEntryPeriod } from '../../utils/attraction-entry-context';

export function AttractionRulesPane(p: {
  supplierId: string;
  contractId?: string;
  seasonId?: string;
  period: AttractionEntryPeriod | null;
  valid: boolean;
  /** Loại NCC; mặc định cảnh điểm. Visa dùng chung khung hiển thị này. */
  service?: 'attraction' | 'visa';
}) {
  const service = p.service ?? 'attraction';
  const { can, user } = usePermissions();
  const allowed = can('rules.view');
  const seasons = useSeasons(),
    segments = useSegments(),
    regions = useRegions();
  const name = catalogNames({ seasons: seasons.data, segments: segments.data, regions: regions.data });
  const query = useQuery({
    queryKey: [
      'rules',
      `${service}-context`,
      user?.id,
      p.supplierId,
      p.contractId,
      p.seasonId,
      p.period?.from,
      p.period?.to,
    ],
    enabled: allowed && !!p.period && p.valid,
    queryFn: () =>
      (service === 'visa' ? visaPricesApi : attractionPricesApi).rules({
        supplierId: +p.supplierId,
        priceContractId: p.contractId ? +p.contractId : undefined,
        seasonId: p.seasonId ? +p.seasonId : undefined,
        validFrom: p.period!.from,
        validTo: p.period!.to,
      }),
  });
  if (!allowed) return <p className="text-caption text-ink-3">Bạn chưa có quyền xem quy tắc giá.</p>;
  if (!p.period || !p.valid)
    return <p className="text-caption text-ink-3">Chọn hợp đồng và mùa hợp lệ để xem quy tắc liên quan.</p>;
  if (query.isError)
    return (
      <div role="alert" className="grid gap-2 text-caption">
        <p>Chưa tải được quy tắc giá.</p>
        <Button type="button" variant="outline" onClick={() => void query.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  if (query.isLoading || !query.data) return <p className="text-caption text-ink-3">Đang tra cứu quy tắc…</p>;
  return (
    <div className="grid content-start gap-3">
      <h3 className="font-semibold">Quy tắc giá liên quan ({query.data.rules.length})</h3>
      {!query.data.rules.length && (
        <p className="text-caption text-ink-3">Chưa có quy tắc đang áp dụng phù hợp với NCC và mùa này.</p>
      )}
      {query.data.rules.map((m) => (
        <article
          key={m.rule.id}
          className="grid gap-1 rounded-xl border border-rule bg-sheet p-3 shadow-card"
        >
          <p className="text-caption text-ink-3">
            {m.source === 'supplier' ? 'Riêng NCC này' : 'Áp chung'} · {RULE_KIND_LABELS[m.rule.kind]}
          </p>
          <h4 className="font-semibold">{m.rule.name}</h4>
          <p>{ruleValueText(m.rule)}</p>
          <p className="text-caption text-ink-3">{validityText(m.rule)}</p>
          {m.rule.conditions.length > 0 && (
            <p className="text-caption">
              Điều kiện: <ConditionsText conditions={m.rule.conditions} name={name} />
            </p>
          )}
          {m.rule.note && <p className="text-caption text-ink-3">{m.rule.note}</p>}
        </article>
      ))}
    </div>
  );
}
