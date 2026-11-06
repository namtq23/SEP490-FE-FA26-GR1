import { Navigation, TrendingUp, Users, ShieldAlert } from 'lucide-react';
import { EditSheet } from '@/components/common/EditSheet';
import { Skeleton } from '@/components/ui/skeleton';
import { formatNumber } from '@/lib/format';
import { useRouteDetail } from '../../hooks/use-transport';

interface RouteDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  routeId?: string;
  routeName?: string;
}

export function RouteDetailSheet({ open, onOpenChange, routeId, routeName }: RouteDetailSheetProps) {
  const { data: route, isLoading, error } = useRouteDetail(open ? routeId : undefined);

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title="Chi tiết tuyến xe"
      description={routeName ?? (route ? route.name : 'Đang tải...')}
      readOnly
      size="narrow"
    >
      {isLoading ? (
        <div className="flex flex-col gap-4 py-2" aria-busy="true">
          <Skeleton className="h-6 w-3/4" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-32 w-full" />
        </div>
      ) : error || !route ? (
        <div className="rounded-md border border-rule bg-surface-warn/10 p-4 text-ink-2">
          Không tìm thấy thông tin tuyến xe hoặc xảy ra lỗi tải dữ liệu.
        </div>
      ) : (
        <div className="flex flex-col gap-6 py-2">
          {/* Thông tin hành trình */}
          <section className="flex flex-col gap-3 rounded-lg border border-rule bg-canvas/40 p-4">
            <h3 className="flex items-center gap-2 font-medium text-ink">
              <Navigation className="h-4 w-4 text-primary-ink" />
              Lộ trình di chuyển
            </h3>
            <div className="grid grid-cols-2 gap-3 text-caption">
              <div>
                <span className="text-ink-3">Điểm đi:</span>
                <p className="font-semibold text-ink">{route.origin || '—'}</p>
              </div>
              <div>
                <span className="text-ink-3">Điểm đến:</span>
                <p className="font-semibold text-ink">{route.destination || '—'}</p>
              </div>
              <div>
                <span className="text-ink-3">Khoảng cách:</span>
                <p className="font-semibold text-ink">
                  {route.distanceKm != null ? `${formatNumber(route.distanceKm)} km` : '—'}
                </p>
              </div>
              <div>
                <span className="text-ink-3">Thời gian chuẩn:</span>
                <p className="font-semibold text-ink">
                  {route.standardHours != null ? `${formatNumber(route.standardHours)} giờ` : '—'}
                </p>
              </div>
            </div>
            {route.supplier && (
              <div className="mt-2 border-t border-rule pt-2 text-caption">
                <span className="text-ink-3">Nhà cung cấp: </span>
                <span className="font-medium text-ink">
                  {route.supplier.name} ({route.supplier.code})
                </span>
                <span className="ml-2 text-ink-3">[{route.supplier.status}]</span>
              </div>
            )}
          </section>

          {/* Mức độ sử dụng */}
          <section className="flex flex-col gap-3 rounded-lg border border-rule p-4">
            <h3 className="flex items-center gap-2 font-medium text-ink">
              <TrendingUp className="h-4 w-4 text-secondary-ink" />
              Mức sử dụng tuyến trong hệ thống
            </h3>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-md bg-canvas p-2.5">
                <div className="text-section font-bold tabular-nums text-ink">
                  {route.usage.servicePriceCount}
                </div>
                <div className="text-caption text-ink-3">Mức giá đã tạo</div>
              </div>
              <div className="rounded-md bg-canvas p-2.5">
                <div className="text-section font-bold tabular-nums text-ink">
                  {route.usage.tourItemCount}
                </div>
                <div className="text-caption text-ink-3">Mục tour áp dụng</div>
              </div>
              <div className="rounded-md bg-canvas p-2.5">
                <div className="text-section font-bold tabular-nums text-ink">
                  {route.usage.tourGroupServiceCount}
                </div>
                <div className="text-caption text-ink-3">Dịch vụ đoàn</div>
              </div>
            </div>
            {route.usage.servicePriceCount + route.usage.tourItemCount + route.usage.tourGroupServiceCount > 0 && (
              <p className="flex items-center gap-1.5 text-caption text-amber-700">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                Tuyến này đang có dữ liệu sử dụng, không được xoá tuyến.
              </p>
            )}
          </section>

          {/* Các loại xe đã cấu hình giá */}
          <section className="flex flex-col gap-2">
            <h3 className="flex items-center gap-2 font-medium text-ink">
              <Users className="h-4 w-4 text-primary-ink" />
              Loại xe đã có giá áp dụng ({route.pricedVehicleTypes.length})
            </h3>
            {route.pricedVehicleTypes.length === 0 ? (
              <p className="text-caption text-ink-3 italic">
                Chưa có loại xe nào được nhập giá cho tuyến này trong bảng giá.
              </p>
            ) : (
              <div className="divide-y divide-rule rounded-md border border-rule">
                {route.pricedVehicleTypes.map((vt) => (
                  <div key={vt.id} className="flex items-center justify-between px-3 py-2 text-table">
                    <div>
                      <span className="font-medium text-ink">{vt.name}</span>
                      {vt.seatCapacity != null && (
                        <span className="ml-2 text-caption text-ink-3">({vt.seatCapacity} chỗ)</span>
                      )}
                    </div>
                    <span className="rounded-full bg-canvas px-2.5 py-0.5 text-caption font-medium tabular-nums text-ink-2">
                      {vt.activePriceCount} mức giá
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </EditSheet>
  );
}
