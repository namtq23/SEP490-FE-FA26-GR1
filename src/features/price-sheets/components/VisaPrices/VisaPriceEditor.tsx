import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { useContracts, useSupplier } from '@/features/suppliers/hooks/use-suppliers';
import { VISA_SERVICE_TIER_LABELS, type VisaService } from '@/features/suppliers/services/service-item.types';
import { today } from '@/lib/clock';
import { USE_MOCK } from '@/lib/config';
import { formatDateRange, formatNumber } from '@/lib/format';
import { useServiceMutation } from '@/lib/query';
import {
  visaPricesApi,
  type DirectVisaPrice,
  type DirectVisaPriceItem,
  type VisaPricingUnit,
} from '../../services/visa-prices.api';
import {
  ANNUAL,
  NO_CONTRACT,
  attractionPeriod,
  contractPeriodError,
  type AttractionEntrySelection,
} from '../../utils/attraction-entry-context';
import { AttractionContextFields } from '../AttractionPrices/AttractionContextFields';
import { AttractionRulesPane } from '../AttractionPrices/AttractionRulesPane';

const UNIT_LABELS: Record<VisaPricingUnit, string> = { PERSON: 'USD/người', GROUP: 'USD/đoàn' };
interface Draft {
  price: string;
  unit: VisaPricingUnit;
}

/** Số USD tối đa 2 chữ số thập phân; chấp nhận dấu phẩy. */
const parseUsd = (text: string) => {
  const n = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(n) && n >= 0 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-6
    ? n
    : null;
};

/**
 * Nhập giá visa trực tiếp (USD) cho NCC visa: mỗi dịch vụ (sân bay × gói × loại visa) một dòng,
 * chọn hợp đồng/mùa (hoặc quanh năm) rồi lưu cả bảng một lần vào Kho giá.
 */
export function VisaPriceEditor({ supplierId }: { supplierId: string }) {
  const seasons = useSeasons();
  const contracts = useContracts(supplierId);
  const profile = useSupplier(supplierId);
  const prices = useQuery({
    queryKey: ['visa-prices', supplierId],
    queryFn: () => visaPricesApi.list(supplierId),
    enabled: !USE_MOCK,
  });
  const { can } = usePermissions();
  const editable =
    can('price_sheets.edit', { serviceType: 'visa' }) && profile.data?.supplier.status === 'active';
  const [selection, setSelection] = useState<AttractionEntrySelection>({
    contractId: NO_CONTRACT,
    seasonId: ANNUAL,
    year: today().slice(0, 4),
  });
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [error, setError] = useState<string | null>(null);

  const period = attractionPeriod(selection, seasons.data ?? []);
  const supplierContracts = (contracts.data ?? []).filter((c) => c.supplierId === supplierId);
  const contract = supplierContracts.find((c) => c.id === selection.contractId);
  const contextError = contractPeriodError(contract, selection, period);
  const services = useMemo(
    () => (profile.data?.items ?? []).filter((i): i is VisaService => i.type === 'visa'),
    [profile.data],
  );
  const all = prices.data ?? [];

  /** Giá đang dùng đúng bối cảnh (cùng hợp đồng/mùa/khoảng ngày) → khi lưu thì thay giá, giữ lịch sử. */
  const currentOf = (serviceId: string, unit: VisaPricingUnit) =>
    period
      ? all.find(
          (p) =>
            p.isActive &&
            p.visaServiceId === +serviceId &&
            p.pricingUnit === unit &&
            p.validFrom === period.from &&
            p.validTo === period.to &&
            (p.priceContractId ? String(p.priceContractId) : NO_CONTRACT) === selection.contractId &&
            (p.seasonId ? String(p.seasonId) : ANNUAL) === selection.seasonId,
        )
      : undefined;

  /** Chưa có giá đang dùng nào (kể cả bối cảnh khác) → coi là báo giá riêng theo từng yêu cầu. */
  const hasAnyPrice = (serviceId: string) => all.some((p) => p.isActive && p.visaServiceId === +serviceId);

  const save = useServiceMutation(visaPricesApi.saveMany, {
    invalidate: [['visa-prices'], ['rates'], ['suppliers'], ['dashboard']],
    successMessage: (rows) => `Đã lưu ${rows.length} giá visa vào Kho giá`,
    onSuccess: () => {
      setDrafts({});
      setError(null);
    },
  });

  const submit = () => {
    if (!period || contextError) return;
    const items: DirectVisaPriceItem[] = [];
    for (const s of services) {
      const d = drafts[s.id];
      if (!d || d.price.trim() === '') continue;
      const unitPrice = parseUsd(d.price);
      if (unitPrice === null) {
        setError(`Giá của "${s.name}" phải là số USD không âm, tối đa 2 chữ số thập phân.`);
        return;
      }
      items.push({
        visaServiceId: +s.id,
        previousPriceId: currentOf(s.id, d.unit)?.id,
        priceContractId: selection.contractId === NO_CONTRACT ? null : +selection.contractId,
        seasonId: selection.seasonId === ANNUAL ? null : +selection.seasonId,
        unitPrice,
        pricingUnit: d.unit,
        validFrom: period.from,
        validTo: period.to,
      });
    }
    if (!items.length) {
      setError('Nhập giá cho ít nhất một dịch vụ.');
      return;
    }
    setError(null);
    save.mutate({ supplierId: +supplierId, items });
  };

  if (USE_MOCK)
    return (
      <Banner
        variant="warning"
        title="Giá visa trực tiếp sử dụng API thật"
        detail="Mở chế độ dữ liệu API để nhập và kiểm tra Kho giá."
      />
    );
  if (profile.isError || prices.isError)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được giá visa"
        detail="Kiểm tra quyền truy cập và kết nối API."
        action={
          <Button
            variant="outline"
            onClick={() => {
              void profile.refetch();
              void prices.refetch();
            }}
          >
            Thử lại
          </Button>
        }
      />
    );
  if (!profile.data || prices.isLoading) return <p role="status">Đang tải giá visa…</p>;
  if (profile.data.supplier.type !== 'visa')
    return <Banner variant="danger" title="Màn này chỉ dùng cho NCC visa" />;

  const dirtyCount = Object.values(drafts).filter((d) => d.price.trim() !== '').length;
  const setDraft = (id: string, patch: Partial<Draft>) =>
    setDrafts((cur) => ({
      ...cur,
      [id]: { ...(cur[id] ?? { price: '', unit: 'PERSON' as VisaPricingUnit }), ...patch },
    }));

  const historyTable = (rows: DirectVisaPrice[]) => (
    <div className="min-w-0 overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="w-full min-w-[640px] text-left text-table">
        <thead className="bg-sheet-2 text-caption text-ink-3">
          <tr>
            {['Dịch vụ', 'Giá', 'Mùa / hiệu lực', 'Trạng thái'].map((label) => (
              <th className="p-3" key={label}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const service = services.find((s) => +s.id === row.visaServiceId);
            const status = !row.isActive
              ? 'Đã ngừng dùng'
              : row.validTo < today()
                ? 'Hết hiệu lực'
                : row.validFrom > today()
                  ? 'Sắp áp dụng'
                  : 'Còn hiệu lực';
            return (
              <tr key={row.id} className="border-t border-rule align-top">
                <td className="p-3">
                  <p className="font-medium">{service?.name ?? `Dịch vụ #${row.visaServiceId}`}</p>
                  <p className="text-caption text-ink-3">
                    {[
                      service?.airportCode,
                      service?.serviceTier && VISA_SERVICE_TIER_LABELS[service.serviceTier],
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                </td>
                <td className="p-3 font-semibold whitespace-nowrap">
                  {formatNumber(row.netPrice, 2)} {row.currencyCode}
                  <p className="text-caption font-normal text-ink-3">
                    {row.pricingUnit === 'GROUP' ? 'theo đoàn' : 'theo người'}
                  </p>
                </td>
                <td className="p-3">
                  <p className="font-medium">
                    {row.seasonId
                      ? (seasons.data?.find((s) => +s.id === row.seasonId)?.name ?? `Mùa #${row.seasonId}`)
                      : 'Quanh năm'}
                  </p>
                  {formatDateRange(row.validFrom, row.validTo)}
                  {row.priceContractId && (
                    <p className="text-caption text-ink-3">
                      HĐ:{' '}
                      {supplierContracts.find((c) => +c.id === row.priceContractId)?.code ??
                        row.priceContractId}
                    </p>
                  )}
                </td>
                <td className="p-3 text-caption">{status}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <p className="p-6 text-center text-ink-3">Chưa có giá trong nhóm này.</p>}
    </div>
  );

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <PageHeader
        title={`Giá visa · ${profile.data.supplier.name}`}
        description="Giá dịch vụ đón khách nhập cảnh (USD) · áp dụng mọi thị trường."
        actions={
          editable && (
            <Button disabled={!dirtyCount || !period || !!contextError || save.isPending} onClick={submit}>
              Lưu {dirtyCount ? `${dirtyCount} giá` : 'giá'} vào Kho giá
            </Button>
          )
        }
      />
      {!services.length && (
        <p>
          Chưa có dịch vụ visa.{' '}
          <Link className="text-primary underline" to={`/suppliers/${supplierId}`}>
            Mở hồ sơ NCC để thêm dịch vụ visa
          </Link>
          .
        </p>
      )}
      <section className="grid gap-3 rounded-xl border border-rule bg-sheet p-4 shadow-card">
        <AttractionContextFields
          selection={selection}
          onChange={(value) => {
            setSelection(value);
            setDrafts({});
          }}
          contracts={supplierContracts}
          seasons={seasons.data ?? []}
          period={period}
          disabled={seasons.isLoading || contracts.isLoading}
        />
        {contextError && (
          <p role="alert" className="text-caption text-danger">
            {contextError}
          </p>
        )}
      </section>
      <section
        className="rounded-xl border border-rule bg-sheet p-4 shadow-card"
        aria-label="Quy tắc giá liên quan"
      >
        <AttractionRulesPane
          service="visa"
          supplierId={supplierId}
          contractId={selection.contractId === NO_CONTRACT ? undefined : selection.contractId}
          seasonId={selection.seasonId === ANNUAL ? undefined : selection.seasonId}
          period={period}
          valid={!contextError}
        />
      </section>
      {error && (
        <p role="alert" className="text-caption text-danger">
          {error}
        </p>
      )}
      <div className="min-w-0 overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
        <table className="w-full min-w-[820px] text-left text-table">
          <thead className="bg-sheet-2 text-caption text-ink-3">
            <tr>
              {[
                'Sân bay / Cửa khẩu',
                'Gói dịch vụ',
                'Dịch vụ / loại visa',
                'Giá hiện tại',
                'Giá mới',
                'Đơn vị',
              ].map((label) => (
                <th className="p-3" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {services.map((s) => {
              const draft = drafts[s.id] ?? { price: '', unit: 'PERSON' as VisaPricingUnit };
              const current = currentOf(s.id, draft.unit);
              return (
                <tr key={s.id} className="border-t border-rule align-top">
                  <td className="p-3 font-mono">{s.airportCode || '—'}</td>
                  <td className="p-3">{s.serviceTier ? VISA_SERVICE_TIER_LABELS[s.serviceTier] : '—'}</td>
                  <td className="p-3">
                    <p className="font-medium">{s.name}</p>
                    <p className="text-caption text-ink-3">{s.visaTypeName}</p>
                    {s.processNotes && (
                      <details className="text-caption text-ink-2">
                        <summary className="cursor-pointer">Quy trình</summary>
                        <p className="whitespace-pre-wrap">{s.processNotes}</p>
                      </details>
                    )}
                  </td>
                  <td className="p-3 whitespace-nowrap">
                    {current ? (
                      `${formatNumber(current.netPrice, 2)} ${UNIT_LABELS[draft.unit]}`
                    ) : hasAnyPrice(s.id) ? (
                      '—'
                    ) : (
                      <span className="text-ink-2">Báo giá riêng</span>
                    )}
                  </td>
                  <td className="p-3">
                    <input
                      className="h-10 w-28 rounded-md border border-rule bg-sheet px-3 text-right"
                      inputMode="decimal"
                      aria-label={`Giá mới của ${s.name}`}
                      placeholder="USD"
                      disabled={!editable || !period || !!contextError}
                      value={draft.price}
                      onChange={(e) => setDraft(s.id, { price: e.target.value })}
                    />
                  </td>
                  <td className="p-3">
                    <select
                      className="h-10 rounded-md border border-rule bg-sheet px-2"
                      aria-label={`Đơn vị giá của ${s.name}`}
                      disabled={!editable}
                      value={draft.unit}
                      onChange={(e) => setDraft(s.id, { unit: e.target.value as VisaPricingUnit })}
                    >
                      <option value="PERSON">{UNIT_LABELS.PERSON}</option>
                      <option value="GROUP">{UNIT_LABELS.GROUP}</option>
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!services.length && <p className="p-6 text-center text-ink-3">Chưa có dịch vụ visa để nhập giá.</p>}
      </div>
      <h2 className="text-h3 font-serif">Giá visa đang dùng / theo thời hạn</h2>
      {historyTable(all.filter((p) => p.isActive))}
      <details className="grid gap-3">
        <summary className="cursor-pointer py-2 text-table text-ink-2">
          Lịch sử giá đã ngừng dùng ({all.filter((p) => !p.isActive).length})
        </summary>
        {historyTable(all.filter((p) => !p.isActive))}
      </details>
    </div>
  );
}
