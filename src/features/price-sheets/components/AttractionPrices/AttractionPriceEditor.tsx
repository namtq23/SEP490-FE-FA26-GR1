import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';
import { Plus } from 'lucide-react';
import { Banner } from '@/components/common/Banner';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { useSupplier } from '@/features/suppliers/hooks/use-suppliers';
import type { AttractionTicket } from '@/features/suppliers/services/service-item.types';
import { today } from '@/lib/clock';
import { USE_MOCK } from '@/lib/config';
import { useServiceMutation } from '@/lib/query';
import { priceSheetKeys } from '../../hooks/use-price-sheets';
import { supplierPriceKeys } from '../../hooks/use-supplier-prices';
import { attractionPricesApi, type DirectTicketPrice } from '../../services/attraction-prices.api';
import { splitPriceSource } from '../../utils/attraction-price-source';
import { priceStatus } from '../../utils/price-status';
import { AttractionPriceForm } from './AttractionPriceForm';
import { ANNUAL, NO_CONTRACT, selectionForPrice } from '../../utils/attraction-entry-context';
import { useSeasons } from '@/features/settings/hooks/use-catalog';
import { PriceDocsPane, type SavedPriceDoc } from '../shared/PriceDocsPane';
import { PriceListTable, type PriceRowView } from '../shared/PriceListTable';
import { PriceTabs } from '../shared/PriceTabs';

/** Giá vé cảnh điểm nhập trực tiếp: chia tab Đang dùng · Lịch sử thay cho một trang cuộn dài. */
export function AttractionPriceEditor({ supplierId }: { supplierId: string }) {
  const [params] = useSearchParams();
  const seasons = useSeasons();
  const profile = useSupplier(supplierId);
  const prices = useQuery({
    queryKey: ['attraction-prices', supplierId],
    queryFn: () => attractionPricesApi.list(supplierId),
    enabled: !USE_MOCK,
  });
  const [editing, setEditing] = useState<DirectTicketPrice | 'new' | null>(
    params.get('entry') === '1' ? 'new' : null,
  );
  const [tab, setTab] = useState('current');
  const { can } = usePermissions();
  const editable =
    can('price_sheets.edit', { serviceType: 'attraction' }) && profile.data?.supplier.status === 'active';
  const save = useServiceMutation(attractionPricesApi.save, {
    invalidate: [['attraction-prices'], supplierPriceKeys.all, priceSheetKeys.all, ['rates'], ['suppliers'], ['dashboard']],
    successMessage: 'Đã lưu giá vé vào Kho giá',
    onSuccess: () => setEditing(null),
  });
  const tickets = (profile.data?.items ?? []).filter((i): i is AttractionTicket => i.type === 'attraction');
  if (USE_MOCK)
    return (
      <Banner
        variant="warning"
        title="Giá vé trực tiếp sử dụng API thật"
        detail="Mở chế độ dữ liệu API để nhập và kiểm tra Kho giá."
      />
    );
  if (profile.isError || prices.isError)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được giá vé cảnh điểm"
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
  if (!profile.data || prices.isLoading) return <p role="status">Đang tải giá vé…</p>;
  if (profile.data.supplier.type !== 'attraction')
    return <Banner variant="danger" title="Màn này chỉ dùng cho NCC cảnh điểm" />;
  const data = prices.data ?? [];

  const toRow = (row: DirectTicketPrice): PriceRowView => {
    const ticket = tickets.find((t) => +t.id === row.ticketTypeId);
    const source = splitPriceSource(row.conditions);
    return {
      id: row.id,
      name: ticket?.name ?? `Vé #${row.ticketTypeId}`,
      sub: ticket?.venue,
      net: row.netPrice,
      currency: row.currencyCode,
      seasonLabel: row.seasonId
        ? (seasons.data?.find((s) => +s.id === row.seasonId)?.name ?? `Mùa #${row.seasonId}`)
        : selectionForPrice(row).seasonId === ANNUAL
          ? `Quanh năm ${row.validFrom.slice(0, 4)}`
          : 'Hiệu lực đã lưu',
      from: row.validFrom,
      to: row.validTo,
      contractLabel: row.priceContractId
        ? (profile.data.contracts.find((c) => +c.id === row.priceContractId)?.code ?? String(row.priceContractId))
        : null,
      status: priceStatus(row),
      note:
        source.note || row.focPaidQuantity || source.url ? (
          <>
            {source.note}
            {row.focPaidQuantity && (
              <p>
                FOC {row.focPaidQuantity}+{row.focFreeQuantity}
              </p>
            )}
            {source.url && (
              <a className="mt-1 block text-primary underline" href={source.url} target="_blank" rel="noreferrer">
                Xem tài liệu tham khảo
              </a>
            )}
          </>
        ) : null,
      action:
        editable && row.isActive ? (
          <Button
            size="sm"
            variant="outline"
            disabled={editing !== null || row.currencyCode !== 'VND'}
            title={row.currencyCode !== 'VND' ? 'Giá ngoại tệ được giữ nguyên; màn này nhập VND.' : undefined}
            onClick={() => setEditing(row)}
          >
            Cập nhật giá
          </Button>
        ) : null,
    };
  };
  const activeRows = data.filter((p) => p.isActive).map(toRow);
  const historyRows = data.filter((p) => !p.isActive).map(toRow);

  // Tài liệu tham khảo đã gắn theo từng dòng giá (URL nằm trong điều kiện giá).
  const savedDocs: SavedPriceDoc[] = data.flatMap((row) => {
    const url = splitPriceSource(row.conditions).url;
    if (!url) return [];
    const ticket = tickets.find((t) => +t.id === row.ticketTypeId);
    return [
      {
        id: row.id,
        label: `${ticket?.name ?? `Vé #${row.ticketTypeId}`} · ${row.validFrom} → ${row.validTo}`,
        url,
      },
    ];
  });

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4">
      <PageHeader
        title={`Giá vé · ${profile.data.supplier.name}`}
        description="Giá vé theo mùa · áp dụng mọi thị trường."
        actions={
          editable && (
            <Button disabled={!tickets.length || editing !== null} onClick={() => setEditing('new')}>
              <Plus />
              Nhập giá vé
            </Button>
          )
        }
      />
      {!tickets.length && (
        <p>
          Chưa có loại vé.{' '}
          <Link className="text-primary underline" to={`/suppliers/${supplierId}`}>
            Mở hồ sơ NCC để thêm điểm tham quan và loại vé
          </Link>
          .
        </p>
      )}
      {editing !== null && (
        <AttractionPriceForm
          key={editing === 'new' ? 'new' : editing.id}
          supplierId={supplierId}
          tickets={tickets}
          previous={editing === 'new' ? undefined : editing}
          saving={save.isPending}
          initialSelection={{
            contractId: params.get('contractId') ?? NO_CONTRACT,
            seasonId: params.get('seasonId') ?? ANNUAL,
            year: params.get('year') ?? today().slice(0, 4),
          }}
          onSave={(input) => save.mutate(input)}
          onClose={() => setEditing(null)}
        />
      )}
      <PriceTabs
        label="Giá vé cảnh điểm"
        value={tab}
        onValueChange={setTab}
        tabs={[
          {
            value: 'current',
            label: 'Đang dùng',
            count: activeRows.length,
            content: <PriceListTable caption="Giá vé đang dùng" rows={activeRows} emptyText="Chưa có giá vé đang dùng." />,
          },
          {
            value: 'docs',
            label: 'Tài liệu',
            count: savedDocs.length,
            content: (
              <PriceDocsPane
                contracts={profile.data.contracts}
                defaultContractId={params.get('contractId') ?? undefined}
                editable={!!editable}
                savedDocs={savedDocs}
              />
            ),
          },
          {
            value: 'history',
            label: 'Lịch sử',
            count: historyRows.length,
            content: (
              <PriceListTable
                caption="Lịch sử giá vé đã ngừng dùng"
                rows={historyRows}
                emptyText="Chưa có giá vé nào bị thay thế hoặc ngừng dùng."
              />
            ),
          },
        ]}
      />
    </div>
  );
}
