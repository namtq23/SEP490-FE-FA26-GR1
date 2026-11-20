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
import { formatNumber } from '@/lib/format';
import { useServiceMutation } from '@/lib/query';
import { supplierPriceKeys } from '../../hooks/use-supplier-prices';
import { priceSheetKeys } from '../../hooks/use-price-sheets';
import { useUnsavedGuard } from '../../hooks/use-unsaved-guard';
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
import { joinPriceSource, splitPriceSource } from '../../utils/attraction-price-source';
import type { SheetFile } from '../../services/price-sheet.types';
import { priceStatus } from '../../utils/price-status';
import { AttractionContextFields } from '../AttractionPrices/AttractionContextFields';
import { AttractionRulesPane } from '../AttractionPrices/AttractionRulesPane';
import { PriceDocsPane, type SavedPriceDoc } from '../shared/PriceDocsPane';
import { PriceListTable, type PriceRowView } from '../shared/PriceListTable';
import { PriceSaveBar } from '../shared/PriceSaveBar';
import { PriceTabs } from '../shared/PriceTabs';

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
 * chọn hợp đồng/mùa (hoặc quanh năm) rồi lưu cả bảng một lần vào Kho giá. Chia tab Nhập giá · Quy tắc ·
 * Đang dùng · Lịch sử; nút Lưu nằm ở thanh dính đáy nên không phải cuộn lên đầu trang.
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
  // File bảng giá NCC gửi về cho đợt nhập này: lưu cùng điều kiện giá của các dòng được lưu.
  const [sourceFile, setSourceFile] = useState<SheetFile | null>(null);
  const [tab, setTab] = useState('entry');

  const period = attractionPeriod(selection, seasons.data ?? []);
  const supplierContracts = (contracts.data ?? []).filter((c) => c.supplierId === supplierId);
  const contract = supplierContracts.find((c) => c.id === selection.contractId);
  const contextError = contractPeriodError(contract, selection, period);
  const services = useMemo(
    () => (profile.data?.items ?? []).filter((i): i is VisaService => i.type === 'visa'),
    [profile.data],
  );
  const all = prices.data ?? [];
  const dirtyCount = Object.values(drafts).filter((d) => d.price.trim() !== '').length;

  const save = useServiceMutation(visaPricesApi.saveMany, {
    invalidate: [
      ['visa-prices'],
      supplierPriceKeys.all,
      priceSheetKeys.all,
      ['rates'],
      ['suppliers'],
      ['dashboard'],
    ],
    successMessage: (rows) => `Đã lưu ${rows.length} giá visa vào Kho giá`,
    onSuccess: () => {
      setDrafts({});
      setSourceFile(null);
      setError(null);
    },
  });
  const { guardDialog } = useUnsavedGuard({
    dirty: dirtyCount > 0,
    busy: save.isPending,
    what: 'nhập giá visa',
  });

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

  const submit = () => {
    if (!period || contextError) return;
    const items: DirectVisaPriceItem[] = [];
    for (const s of services) {
      const d = drafts[s.id];
      if (!d || d.price.trim() === '') continue;
      const unitPrice = parseUsd(d.price);
      if (unitPrice === null) {
        setError(`Giá của "${s.name}" phải là số USD không âm, tối đa 2 chữ số thập phân.`);
        setTab('entry');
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
        conditions: sourceFile?.url ? joinPriceSource('', sourceFile.url) : undefined,
      });
    }
    if (!items.length) {
      setError('Nhập giá cho ít nhất một dịch vụ.');
      return;
    }
    if (sourceFile?.url && !sourceFile.url.startsWith('https://')) {
      setError('File mới chỉ là bản xem trước cục bộ. Cần cấu hình Cloudinary để lưu tài liệu lâu dài.');
      setTab('docs');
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

  const setDraft = (id: string, patch: Partial<Draft>) =>
    setDrafts((cur) => ({
      ...cur,
      [id]: { ...(cur[id] ?? { price: '', unit: 'PERSON' as VisaPricingUnit }), ...patch },
    }));

  const changeContext = (value: AttractionEntrySelection) => {
    if (dirtyCount > 0 && !window.confirm('Đổi hợp đồng hoặc mùa sẽ bỏ các giá đang nhập. Tiếp tục?')) return;
    setSelection(value);
    setDrafts({});
  };

  const toRow = (p: DirectVisaPrice): PriceRowView => {
    const service = services.find((s) => +s.id === p.visaServiceId);
    return {
      id: p.id,
      name: service?.name ?? `Dịch vụ #${p.visaServiceId}`,
      sub: [service?.airportCode, service?.serviceTier && VISA_SERVICE_TIER_LABELS[service.serviceTier]]
        .filter(Boolean)
        .join(' · '),
      net: p.netPrice,
      currency: p.currencyCode,
      unitLabel: p.pricingUnit === 'GROUP' ? 'theo đoàn' : 'theo người',
      seasonLabel: p.seasonId
        ? (seasons.data?.find((s) => +s.id === p.seasonId)?.name ?? `Mùa #${p.seasonId}`)
        : 'Quanh năm',
      from: p.validFrom,
      to: p.validTo,
      contractLabel: p.priceContractId
        ? (supplierContracts.find((c) => +c.id === p.priceContractId)?.code ?? String(p.priceContractId))
        : null,
      status: priceStatus(p),
      note: splitPriceSource(p.conditions).url ? (
        <a
          className="text-primary underline"
          href={splitPriceSource(p.conditions).url}
          target="_blank"
          rel="noreferrer"
        >
          Xem tài liệu tham khảo
        </a>
      ) : null,
    };
  };
  const activeRows = all.filter((p) => p.isActive).map(toRow);
  const historyRows = all.filter((p) => !p.isActive).map(toRow);

  // Tài liệu tham khảo đã gắn theo từng dòng giá (URL nằm trong điều kiện giá).
  const savedDocs: SavedPriceDoc[] = all.flatMap((p) => {
    const url = splitPriceSource(p.conditions).url;
    if (!url) return [];
    const service = services.find((x) => +x.id === p.visaServiceId);
    return [
      {
        id: p.id,
        label: `${service?.name ?? `Dịch vụ #${p.visaServiceId}`} · ${p.validFrom} → ${p.validTo}`,
        url,
      },
    ];
  });

  const entryTable = (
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
  );

  return (
    <div className="flex min-h-[calc(100dvh-var(--size-topbar)-3rem)] min-w-0 flex-col gap-4">
      {guardDialog}
      <PageHeader
        title={`Giá visa · ${profile.data.supplier.name}`}
        description="Giá dịch vụ đón khách nhập cảnh (USD) · áp dụng mọi thị trường."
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
      <section className="grid gap-2 rounded-xl border border-rule bg-sheet p-3 shadow-card">
        <AttractionContextFields
          selection={selection}
          onChange={changeContext}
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
      <PriceTabs
        label="Giá visa"
        value={tab}
        onValueChange={setTab}
        tabs={[
          { value: 'entry', label: 'Nhập giá', content: entryTable },
          {
            value: 'rules',
            label: 'Quy tắc giá',
            content: (
              <section aria-label="Quy tắc giá liên quan">
                <AttractionRulesPane
                  service="visa"
                  supplierId={supplierId}
                  contractId={selection.contractId === NO_CONTRACT ? undefined : selection.contractId}
                  seasonId={selection.seasonId === ANNUAL ? undefined : selection.seasonId}
                  period={period}
                  valid={!contextError}
                />
              </section>
            ),
          },
          {
            value: 'docs',
            label: 'Tài liệu',
            count: savedDocs.length,
            content: (
              <PriceDocsPane
                contracts={supplierContracts}
                defaultContractId={selection.contractId === NO_CONTRACT ? undefined : selection.contractId}
                editable={editable}
                sheetFile={{
                  file: sourceFile,
                  onChange: setSourceFile,
                  hint: 'Link file được lưu cùng điều kiện giá của các dòng khi bấm Lưu vào Kho giá.',
                }}
                savedDocs={savedDocs}
              />
            ),
          },
          {
            value: 'current',
            label: 'Đang dùng',
            count: activeRows.length,
            content: <PriceListTable caption="Giá visa đang dùng" rows={activeRows} />,
          },
          {
            value: 'history',
            label: 'Lịch sử',
            count: historyRows.length,
            content: (
              <PriceListTable
                caption="Lịch sử giá visa đã ngừng dùng"
                rows={historyRows}
                emptyText="Chưa có giá nào bị thay thế hoặc ngừng dùng."
              />
            ),
          },
        ]}
      />
      {editable && (
        <PriceSaveBar
          dirtyCount={dirtyCount}
          saving={save.isPending}
          disabled={!period || !!contextError}
          disabledReason={contextError ?? undefined}
          error={error}
          onSave={submit}
          onDiscard={() => {
            setDrafts({});
            setSourceFile(null);
            setError(null);
          }}
        />
      )}
    </div>
  );
}
