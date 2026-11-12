import { useState } from 'react';
import { Link } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { HttpError } from '@/lib/http-client';
import { DEPARTMENT_LABELS, departmentOfServiceType } from '@/lib/labels';
import { errorMessage } from '@/lib/query';
import { Button } from '@/components/ui/button';
import { PriceListTable, type PriceRowView } from '@/features/price-sheets/components/shared/PriceListTable';
import { PriceTabs } from '@/features/price-sheets/components/shared/PriceTabs';
import { useSupplierPrices } from '@/features/price-sheets/hooks/use-supplier-prices';
import type { SupplierPrice } from '@/features/price-sheets/services/supplier-prices.api';
import { priceStatus } from '@/features/price-sheets/utils/price-status';
import { USE_MOCK } from '@/lib/config';
import { splitServiceName } from '../../utils/live-prices';
import type { SupplierProfile } from '../../services/supplier-view.types';

const UNIT_LABELS: Record<string, string> = {
  PERSON: 'theo người',
  GROUP: 'theo đoàn',
  ROOM: 'theo phòng',
  PACKAGE: 'trọn gói',
  TRIP: 'theo chuyến',
  DAY: 'theo ngày',
};

/** Trang nhập giá của loại NCC: visa và cảnh điểm nhập trực tiếp, các loại khác qua bảng giá theo hợp đồng. */
function entryLink(profile: SupplierProfile): { to: string; label: string } {
  const id = profile.supplier.id;
  switch (profile.supplier.type) {
    case 'visa':
      return { to: `/price-sheets/visa/${id}`, label: 'Nhập / cập nhật giá' };
    case 'attraction':
      return { to: `/price-sheets/attractions/${id}`, label: 'Nhập / cập nhật giá' };
    default:
      return { to: '/price-sheets', label: 'Mở bảng giá' };
  }
}

const toRow = (p: SupplierPrice): PriceRowView => ({
  id: p.id,
  ...splitServiceName(p.serviceName),
  net: p.netPrice ?? p.unitPrice,
  currency: p.currencyCode,
  unitLabel: UNIT_LABELS[p.pricingUnit] ?? null,
  seasonLabel: p.seasonName ?? 'Quanh năm',
  from: p.validFrom,
  to: p.validTo,
  contractLabel: p.contractNumber,
  status: priceStatus(p),
  note:
    p.conditions || p.focPaidQuantity ? (
      <>
        {p.conditions}
        {!!p.focPaidQuantity && (
          <p>
            FOC {p.focPaidQuantity}+{p.focFreeQuantity}
          </p>
        )}
      </>
    ) : null,
});

interface SupplierPricesTabProps {
  profile: SupplierProfile;
  /** Có quyền vào trang nhập giá. */
  canEnter: boolean;
}

/** Tab "Giá & lịch sử" của hồ sơ NCC: giá đang dùng và các lần thay giá trước đó, mọi loại NCC. */
export function SupplierPricesTab({ profile, canEnter }: SupplierPricesTabProps) {
  const prices = useSupplierPrices(profile.supplier.id);
  const [tab, setTab] = useState('current');
  const link = entryLink(profile);

  if (USE_MOCK)
    return (
      <Banner
        variant="warning"
        title="Giá và lịch sử lấy từ API thật"
        detail="Mở chế độ dữ liệu API để xem."
      />
    );
  // 403 không phải lỗi: NCC ngoài bộ phận vẫn mở được hồ sơ, chỉ là không xem được giá.
  if (prices.error instanceof HttpError && prices.error.status === 403)
    return (
      <Banner
        variant="info"
        title="Giá của nhà cung cấp này thuộc bộ phận khác"
        detail={`Chỉ bộ phận ${DEPARTMENT_LABELS[departmentOfServiceType(profile.supplier.type)]} mới xem được giá và lịch sử giá của nhà cung cấp này.`}
      />
    );
  if (prices.isError)
    return (
      <Banner
        variant="danger"
        title="Chưa tải được giá của nhà cung cấp"
        detail={errorMessage(prices.error)}
        action={
          <Button variant="outline" size="sm" onClick={() => void prices.refetch()}>
            Thử lại
          </Button>
        }
      />
    );
  if (prices.isLoading || !prices.data) return <p role="status">Đang tải giá…</p>;

  const active = prices.data.filter((p) => p.isActive).map(toRow);
  const history = prices.data.filter((p) => !p.isActive).map(toRow);

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-table text-ink-2">
          Giá NET của các dịch vụ và lịch sử thay đổi. Giá bị thay thế được giữ lại ở tab Lịch sử.
        </p>
        {canEnter && (
          <Button asChild variant="outline" size="sm">
            <Link to={link.to}>{link.label}</Link>
          </Button>
        )}
      </div>
      <PriceTabs
        label="Giá và lịch sử"
        value={tab}
        onValueChange={setTab}
        tabs={[
          {
            value: 'current',
            label: 'Giá đang dùng',
            count: active.length,
            content: (
              <PriceListTable
                caption="Giá đang dùng của nhà cung cấp"
                rows={active}
                emptyText="Chưa có giá nào. Nhập giá để dịch vụ xuất hiện trong Kho giá."
              />
            ),
          },
          {
            value: 'history',
            label: 'Lịch sử',
            count: history.length,
            content: (
              <PriceListTable
                caption="Lịch sử giá đã ngừng dùng"
                rows={history}
                emptyText="Chưa có giá nào bị thay thế hoặc ngừng dùng."
              />
            ),
          },
        ]}
      />
    </div>
  );
}
