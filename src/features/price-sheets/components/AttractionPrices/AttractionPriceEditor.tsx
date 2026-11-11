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
import { formatNumber, formatDateRange } from '@/lib/format';
import { today } from '@/lib/clock';
import { USE_MOCK } from '@/lib/config';
import { useServiceMutation } from '@/lib/query';
import { attractionPricesApi, type DirectTicketPrice } from '../../services/attraction-prices.api';
import { splitPriceSource } from '../../utils/attraction-price-source';
import { AttractionPriceForm } from './AttractionPriceForm';
import { ANNUAL, NO_CONTRACT, selectionForPrice } from '../../utils/attraction-entry-context';
import { useSeasons } from '@/features/settings/hooks/use-catalog';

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
  const { can } = usePermissions();
  const editable =
    can('price_sheets.edit', { serviceType: 'attraction' }) && profile.data?.supplier.status === 'active';
  const save = useServiceMutation(attractionPricesApi.save, {
    invalidate: [['attraction-prices'], ['rates'], ['suppliers'], ['dashboard']],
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
  const table = (rows: DirectTicketPrice[]) => (
    <div className="min-w-0 overflow-x-auto rounded-xl border border-rule bg-sheet shadow-card">
      <table className="w-full min-w-[760px] text-left text-table">
        <thead className="bg-sheet-2 text-caption text-ink-3">
          <tr>
            {['Điểm tham quan / loại vé', 'Giá áp dụng', 'Mùa / hiệu lực', 'Điều kiện / nguồn giá', ''].map(
              (label, i) => (
                <th className="p-3" key={i}>
                  {label}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const ticket = tickets.find((t) => +t.id === row.ticketTypeId);
            const source = splitPriceSource(row.conditions);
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
                  <p className="font-medium">{ticket?.name ?? `Vé #${row.ticketTypeId}`}</p>
                  <p className="text-caption text-ink-3">{ticket?.venue}</p>
                </td>
                <td className="p-3 font-semibold whitespace-nowrap">
                  {formatNumber(row.netPrice)} {row.currencyCode}
                  {row.netPrice === 0 && <p className="text-caption">Miễn phí</p>}
                </td>
                <td className="p-3">
                  <p className="font-medium">
                    {row.seasonId
                      ? (seasons.data?.find((s) => +s.id === row.seasonId)?.name ?? `Mùa #${row.seasonId}`)
                      : selectionForPrice(row).seasonId === ANNUAL
                        ? `Quanh năm ${row.validFrom.slice(0, 4)}`
                        : 'Hiệu lực đã lưu'}
                  </p>
                  {formatDateRange(row.validFrom, row.validTo)}
                  {row.priceContractId && (
                    <p className="text-caption text-ink-3">
                      HĐ:{' '}
                      {profile.data.contracts.find((c) => +c.id === row.priceContractId)?.code ??
                        row.priceContractId}
                    </p>
                  )}
                  <p className="text-caption text-ink-3">{status}</p>
                </td>
                <td className="max-w-96 p-3 text-caption break-words whitespace-pre-wrap">
                  {source.note || '—'}
                  {row.focPaidQuantity && (
                    <p>
                      FOC {row.focPaidQuantity}+{row.focFreeQuantity}
                    </p>
                  )}
                  {source.url && (
                    <a
                      className="mt-1 block text-primary underline"
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Xem tài liệu tham khảo
                    </a>
                  )}
                </td>
                <td className="p-3">
                  {editable && row.isActive && (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={editing !== null || row.currencyCode !== 'VND'}
                      title={
                        row.currencyCode !== 'VND'
                          ? 'Giá ngoại tệ được giữ nguyên; màn này nhập VND.'
                          : undefined
                      }
                      onClick={() => setEditing(row)}
                    >
                      Cập nhật giá
                    </Button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {!rows.length && <p className="p-6 text-center text-ink-3">Chưa có giá vé trong nhóm này.</p>}
    </div>
  );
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
      <h2 className="text-h3 font-serif">Giá vé đang dùng / theo thời hạn</h2>
      {table(data.filter((p) => p.isActive))}
      <details className="grid gap-3">
        <summary className="cursor-pointer py-2 text-table text-ink-2">
          Lịch sử giá đã ngừng dùng ({data.filter((p) => !p.isActive).length})
        </summary>
        {table(data.filter((p) => !p.isActive))}
      </details>
    </div>
  );
}
