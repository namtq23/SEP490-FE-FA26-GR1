import { Download, FileText } from 'lucide-react';
import { useMemo } from 'react';
import { MoneyText } from '@/components/common/MoneyText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { downloadContractPdf } from '@/lib/cloudinary';
import { formatDate } from '@/lib/format';
import { SERVICE_UNIT_LABELS } from '@/lib/labels';
import { useSupplierPrices } from '@/features/price-sheets/hooks/use-supplier-prices';
import { useContractKinds } from '@/features/settings/hooks/use-catalog';
import type { SupplierProfile } from '../../services/supplier-view.types';
import { contractKindLabel } from '../../services/contract.types';
import { SUPPLIERS_API } from '../../utils/api-mode';
import { formatFileSize } from '../../utils/contract-schema';
import { liveNetByItem } from '../../utils/live-prices';
import { contractBadgeSuffix } from '../../utils/contract-status';
import { serviceSummary } from '../../utils/profile-views';
import { ProfileCard } from './ProfileCard';
import { TabLink } from './TabLink';

/** HĐ hiện hành: mã, trạng thái + ngày còn lại, hiệu lực, loại, ngoại lệ NCC đang áp dụng, file scan. */
export function CurrentContractCard({ profile, onAdd }: { profile: SupplierProfile; onAdd?: () => void }) {
  const c = profile.currentContract;
  const kinds = useContractKinds().data;
  return (
    <ProfileCard
      id="ov-contract"
      title="Hợp đồng hiện hành"
      aside={<TabLink tab="contracts">Tất cả hợp đồng ({profile.contracts.length})</TabLink>}
    >
      {c ? (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-sm bg-sheet-2 px-1.5 py-0.5 font-mono text-mono text-ink">
                {c.code}
              </span>
              <StatusBadge entity="contract" status={c.status} suffix={contractBadgeSuffix(c)} />
              {c.status === 'active' && (
                <span className="text-caption text-ink-3">còn {c.daysLeft} ngày</span>
              )}
            </div>
            <p className="text-table text-ink-2">
              Hiệu lực{' '}
              <strong className="font-semibold text-ink">
                {formatDate(c.validFrom)} – {formatDate(c.validTo)}
              </strong>{' '}
              · {contractKindLabel(kinds, c.kind)}
            </p>
            {profile.activeExceptions.length > 0 && (
              <p className="text-caption text-ink-2">
                Ngoại lệ NCC đang áp dụng: {profile.activeExceptions.join(' · ')}
              </p>
            )}
            {c.note && <p className="text-caption text-ink-3">{c.note}</p>}
          </div>
          {c.file && (
            <div className="flex items-center gap-3 rounded-md border border-rule bg-sheet-2 px-3 py-2">
              <FileText aria-hidden className="size-5 text-gold" strokeWidth={1.5} />
              <div className="flex flex-col">
                <span className="text-table font-medium text-ink">{c.file.name}</span>
                <span className="text-caption text-ink-3">
                  {c.file.pages} trang {c.file.sizeBytes > 0 ? `· ${formatFileSize(c.file.sizeBytes)}` : ''}{' '}
                  {c.createdAt ? `· ${formatDate(c.createdAt)}` : ''}
                </span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => downloadContractPdf(c.file?.url, c.file?.name, c.file?.mimeType)}
                title="Tải file PDF về máy"
                aria-label={`Tải về file ${c.file.name}`}
                className="ml-auto"
              >
                <Download aria-hidden className="size-4 text-ink-2" />
              </Button>
            </div>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-caption text-ink-3">Chưa có hợp đồng — cần ít nhất một HĐ để nhập bảng giá.</p>
          {onAdd && (
            <Button size="sm" onClick={onAdd}>
              Thêm HĐ
            </Button>
          )}
        </div>
      )}
    </ProfileCard>
  );
}

/** Hạng phòng / dịch vụ với giá NET tham khảo (phân khúc đầu tiên, mùa đang/sắp áp dụng). */
export function ServiceSummaryCard({ profile }: { profile: SupplierProfile }) {
  const items = profile.items.filter((i) => i.active);
  const prices = profile.netPrices;
  // API thật không có `netPrices`: lấy giá đang hiệu lực từ Kho giá (tab Giá & lịch sử dùng cùng nguồn).
  const live = useSupplierPrices(SUPPLIERS_API && !prices ? profile.supplier.id : undefined);
  const liveNet = useMemo(
    () => liveNetByItem(live.data, profile.supplier.type),
    [live.data, profile.supplier.type],
  );
  const hotel = profile.supplier.type === 'hotel';
  return (
    <ProfileCard
      id="ov-services"
      title={hotel ? 'Hạng phòng' : 'Dịch vụ'}
      aside={
        items.length > 0 &&
        (prices || !SUPPLIERS_API ? (
          <span className="text-caption text-ink-3">
            {prices
              ? `Giá NET ${prices.segmentName} · ${prices.seasonName}`
              : 'Chưa có giá đã duyệt cho mùa tới'}
          </span>
        ) : (
          <span className="text-caption text-ink-3">Giá NET thấp nhất đang hiệu lực, hoặc sắp áp dụng</span>
        ))
      }
      flush
    >
      {items.length ? (
        <table className="data-table w-full border-collapse">
          <caption className="sr-only">{hotel ? 'Hạng phòng' : 'Dịch vụ'}</caption>
          <thead>
            <tr>
              <th scope="col" className="px-5 text-left">
                {hotel ? 'Hạng phòng' : 'Dịch vụ'}
              </th>
              <th scope="col" className="px-3 text-left">
                Thuộc tính
              </th>
              <th scope="col" className="px-5 text-right">
                Giá NET{SERVICE_UNIT_LABELS[profile.supplier.type]}
              </th>
            </tr>
          </thead>
          <tbody>
            {items.slice(0, 8).map((i) => (
              <tr key={i.id}>
                <td className="px-5 font-medium text-ink">
                  {i.name}
                  {i.type === 'hotel' && i.isRoh && (
                    <span className="ml-2 rounded-sm bg-primary-wash px-1 text-caption text-primary-ink">
                      ROH
                    </span>
                  )}
                </td>
                <td className="px-3 text-ink-2">{serviceSummary(i)}</td>
                <td className="px-5 text-right">
                  <MoneyText
                    value={prices ? prices.byItem[i.id] : liveNet[i.id]?.net}
                    currency={prices?.currency ?? liveNet[i.id]?.currency ?? 'VND'}
                    placeholder="Chưa có giá"
                  />
                  {!prices && liveNet[i.id]?.from && (
                    <span className="block text-caption text-ink-3">
                      áp dụng từ {formatDate(liveNet[i.id].from!)}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="px-5 py-4 text-caption text-ink-3">Chưa có dịch vụ — thêm ở tab Dịch vụ.</p>
      )}
      {items.length > 8 && (
        <div className="border-t border-rule px-5 py-2">
          <TabLink tab="services">Xem tất cả {items.length} dịch vụ</TabLink>
        </div>
      )}
      {SUPPLIERS_API && items.length > 0 && (
        <div className="border-t border-rule px-5 py-2">
          <TabLink tab="prices">Xem giá và lịch sử thay đổi</TabLink>
        </div>
      )}
    </ProfileCard>
  );
}
