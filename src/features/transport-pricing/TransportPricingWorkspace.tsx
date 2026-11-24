import type { ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { InternalVisaPricePanel } from './InternalVisaPricePanel';
export type PricingSection = 'sheets' | 'approvals' | 'catalog';
const titles = { sheets: 'Bảng giá Xe–Visa', approvals: 'Duyệt giá Xe–Visa', catalog: 'Kho giá Xe–Visa' };
export function TransportPricingWorkspace({
  section,
  children,
}: {
  section: PricingSection;
  children: ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const { can } = usePermissions();
  const visa = (params.get('service') ?? (params.get('type') === 'visa' ? 'visa' : 'vehicle')) === 'visa';
  const select = (value: string) =>
    setParams(
      (old) => {
        const next = new URLSearchParams(old);
        next.set('service', value);
        next.delete('type');
        next.delete('status');
        next.delete('q');
        return next;
      },
      { replace: true },
    );
  return (
    <div className="flex min-w-0 flex-col gap-4">
      <PageHeader
        title={titles[section]}
        description={
          visa
            ? 'Visa do công ty cung cấp · Nhân viên nhập, quản lý duyệt · Không cần nhà cung cấp hoặc mùa'
            : 'Giá xe từ nhà cung cấp · Theo hợp đồng, tuyến và loại xe · Giữ quy trình duyệt hiện có'
        }
        actions={
          !visa && section === 'sheets' && can('price_sheets.edit') ? (
            <Button asChild>
              <Link to="/price-sheets/new?type=vehicle">Tạo bảng giá xe</Link>
            </Button>
          ) : undefined
        }
      />
      <nav aria-label="Loại giá Xe–Visa" className="flex flex-wrap gap-2">
        <Button variant={visa ? 'outline' : 'default'} onClick={() => select('vehicle')}>
          Xe · Giá nhà cung cấp
        </Button>
        <Button variant={visa ? 'default' : 'outline'} onClick={() => select('visa')}>
          Visa · Giá nội bộ
        </Button>
      </nav>
      {visa ? <InternalVisaPricePanel section={section} /> : children}
    </div>
  );
}
