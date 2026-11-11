import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { today } from '@/lib/clock';
import { useContracts } from '@/features/suppliers/hooks/use-suppliers';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { StepPicker } from '../NewSheetWizard/StepPicker';
import { AttractionContextFields } from './AttractionContextFields';
import { AttractionRulesPane } from './AttractionRulesPane';
import {
  ANNUAL,
  NO_CONTRACT,
  attractionPeriod,
  contractPeriodError,
  type AttractionEntrySelection,
} from '../../utils/attraction-entry-context';

export function AttractionPriceSetup(p: {
  supplierId: string;
  supplierName: string;
  suppliers: { id: string; name: string }[];
  onSupplierChange: (id: string) => void;
}) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [selection, setSelection] = useState<AttractionEntrySelection>({
    contractId: params.get('contractId') ?? NO_CONTRACT,
    seasonId: params.get('seasonId') ?? ANNUAL,
    year: params.get('year') ?? today().slice(0, 4),
  });
  const contracts = useContracts(p.supplierId),
    seasons = useSeasons();
  const period = attractionPeriod(selection, seasons.data ?? []);
  const contract = contracts.data?.find(
    (c) => c.id === selection.contractId && c.supplierId === p.supplierId,
  );
  const error = contractPeriodError(contract, selection, period);
  const loading = contracts.isLoading || seasons.isLoading;
  const hasError = contracts.isError || seasons.isError;
  const ready = !!period && !error && !loading && !hasError;
  return (
    <div className="grid gap-4">
      <PageHeader
        title="Tạo bảng giá"
        description="Chọn nhà cung cấp, hợp đồng nếu có và mùa áp dụng cho giá vé."
      />
      <nav
        aria-label="Tiến độ bảng giá"
        className="flex flex-wrap items-center gap-3 border-y border-rule bg-sheet-2 p-3 text-table"
      >
        <StepPicker
          step={1}
          name="Nhà cung cấp"
          placeholder="Chọn nhà cung cấp"
          searchPlaceholder="Tìm nhà cung cấp"
          emptyText="Chưa có nhà cung cấp"
          value={p.supplierId}
          valueLabel={p.supplierName}
          options={p.suppliers.map((s) => ({ value: s.id, label: s.name }))}
          onSelect={p.onSupplierChange}
        />
        <span>› {contract?.code ?? 'Không có hợp đồng'}</span>
        <span>
          ›{' '}
          {selection.seasonId === ANNUAL
            ? `Quanh năm ${selection.year}`
            : (seasons.data?.find((s) => s.id === selection.seasonId)?.name ?? 'Chọn mùa')}
        </span>
        <span>› Nhập giá vé</span>
      </nav>
      <section className="grid gap-4 rounded-xl border border-rule bg-sheet p-4 shadow-card">
        <AttractionContextFields
          selection={selection}
          onChange={setSelection}
          contracts={(contracts.data ?? []).filter((c) => c.supplierId === p.supplierId)}
          seasons={seasons.data ?? []}
          period={period}
          disabled={loading}
        />
        {hasError ? (
          <p role="alert" className="text-danger">
            Chưa tải được hợp đồng hoặc mùa.{' '}
            <Button
              variant="outline"
              onClick={() => {
                void contracts.refetch();
                void seasons.refetch();
              }}
            >
              Thử lại
            </Button>
          </p>
        ) : (
          !loading &&
          error && (
            <p role="alert" className="text-caption text-danger">
              {error}
            </p>
          )
        )}
        <div className="flex justify-end">
          <Button
            disabled={!ready}
            onClick={() => {
              const search = new URLSearchParams({
                entry: '1',
                contractId: selection.contractId,
                seasonId: selection.seasonId,
                year: selection.year,
              });
              navigate(`/price-sheets/attractions/${p.supplierId}?${search}`);
            }}
          >
            Mở màn nhập giá vé
          </Button>
        </div>
      </section>
      {ready && (
        <section className="rounded-xl border border-rule bg-sheet p-4 shadow-card">
          <AttractionRulesPane
            supplierId={p.supplierId}
            contractId={selection.contractId === NO_CONTRACT ? undefined : selection.contractId}
            seasonId={selection.seasonId === ANNUAL ? undefined : selection.seasonId}
            period={period}
            valid
          />
        </section>
      )}
    </div>
  );
}
