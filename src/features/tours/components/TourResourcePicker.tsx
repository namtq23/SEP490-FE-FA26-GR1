import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAreas } from '@/features/settings/hooks/use-visa-exemptions';
import { tourResourcesService } from '../services/tour-resources.api';
import { SERVICE_CATEGORIES, type TourItemInput } from '../services/tours.types';
import { TourError, TourNotice } from './TourUi';
import s from './TourResourcePicker.module.css';
export function TourResourcePicker({
  open,
  close,
  add,
  capacity,
  single = false,
}: {
  open: boolean;
  close: () => void;
  add: (items: TourItemInput[]) => void;
  capacity: number;
  single?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [areaId, setAreaId] = useState('');
  const areas = useAreas();
  const areaOptions = [...(areas.data ?? [])].sort(
    (a, b) => a.countryName.localeCompare(b.countryName, 'vi') || a.name.localeCompare(b.name, 'vi'),
  );
  const [supplierId, setSupplierId] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [vehicleTypeId, setVehicleTypeId] = useState(0);
  const suppliers = useQuery({
    queryKey: ['tour-supplier-choices', search, category, areaId],
    queryFn: () => tourResourcesService.suppliers(search, category, areaId),
    enabled: open,
  });
  const resources = useQuery({
    queryKey: ['tour-resource-choices', supplierId],
    queryFn: () => tourResourcesService.resources(supplierId),
    enabled: open && !!supplierId,
  });
  const data = resources.data;
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent className={s.dialog}>
        <DialogHeader>
          <DialogTitle>Chọn dịch vụ từ Nhà cung cấp</DialogTitle>
          <DialogDescription>
            Chọn NCC trong danh mục hiện có, sau đó chọn dịch vụ để ghép vào chương trình ngày.
          </DialogDescription>
        </DialogHeader>
        <div className={s.filters}>
          <Input
            aria-label="Tìm NCC cho lịch trình"
            value={search}
            placeholder="Tìm tên hoặc mã NCC…"
            onChange={(e) => setSearch(e.target.value)}
          />
          <select
            aria-label="Loại NCC"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setSupplierId(0);
              setSelected([]);
              setVehicleTypeId(0);
            }}
          >
            <option value="">Tất cả loại</option>
            {Object.entries(SERVICE_CATEGORIES).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
          <select
            aria-label="Tỉnh/thành của NCC"
            value={areaId}
            onChange={(e) => {
              setAreaId(e.target.value);
              setSupplierId(0);
              setSelected([]);
              setVehicleTypeId(0);
            }}
          >
            <option value="">Mọi tỉnh/thành</option>
            {areaOptions.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
                {a.countryName !== 'Việt Nam' ? ` (${a.countryName})` : ''}
              </option>
            ))}
          </select>
        </div>
        {areaId && suppliers.data && !suppliers.data.data.length && (
          <TourNotice>
            Chưa có NCC nào gắn tỉnh/thành này. NCC cũ có thể chưa chọn tỉnh/thành — bỏ lọc để xem tất cả,
            hoặc cập nhật hồ sơ NCC.
          </TourNotice>
        )}
        <select
          aria-label="Nhà cung cấp cho ngày tour"
          value={supplierId || ''}
          onChange={(e) => {
            setSupplierId(Number(e.target.value));
            setSelected([]);
            setVehicleTypeId(0);
          }}
        >
          <option value="">Chọn NCC</option>
          {suppliers.data?.data.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.code} · {supplier.name}
              {supplier.administrativeAreaName ? ` · ${supplier.administrativeAreaName}` : ''}
            </option>
          ))}
        </select>
        <TourError
          error={suppliers.error ?? resources.error}
          retry={() => {
            void suppliers.refetch();
            if (supplierId) void resources.refetch();
          }}
        />
        {data && (
          <>
            <h3>
              {data.supplier.name} · {SERVICE_CATEGORIES[data.supplier.serviceCategory]}
            </h3>
            {data.supplier.serviceCategory === 'TRANSPORT' && (
              <select
                aria-label="Loại xe sử dụng"
                value={vehicleTypeId || ''}
                onChange={(e) => setVehicleTypeId(Number(e.target.value))}
              >
                <option value="">Chưa chọn loại xe</option>
                {data.vehicleTypes.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} · {v.seatCapacity} chỗ
                  </option>
                ))}
              </select>
            )}
            <div className={s.resources}>
              {data.resources.map((r) => (
                <label key={r.id}>
                  <input
                    type={single ? 'radio' : 'checkbox'}
                    name="supplier-resource"
                    checked={selected.includes(r.id)}
                    onChange={(e) =>
                      setSelected((old) =>
                        e.target.checked
                          ? single
                            ? [r.id]
                            : [...old, r.id]
                          : old.filter((id) => id !== r.id),
                      )
                    }
                  />
                  <span>{r.name}</span>
                </label>
              ))}
              {!data.resources.length && (
                <p>
                  NCC này chưa có dịch vụ chi tiết để chọn. Bổ sung hạng phòng, menu, vé, tuyến xe hoặc visa
                  trong hồ sơ NCC trước.
                </p>
              )}
            </div>
            <TourNotice>
              Nội dung danh mục NCC chỉ xem. Sau khi thêm vào chương trình, nhập số lượng và lưu ngày. Giá sẽ
              được tra theo ngày khởi hành khi tạo báo giá.
            </TourNotice>
          </>
        )}
        <div className={s.actions}>
          <Button type="button" variant="outline" onClick={close}>
            Huỷ
          </Button>
          <Button
            type="button"
            disabled={!selected.length || selected.length > capacity || !data}
            onClick={() => {
              if (!data) return;
              const c = data.supplier.serviceCategory;
              add(
                data.resources
                  .filter((r) => selected.includes(r.id))
                  .map((r) => ({
                    description: r.name,
                    serviceCategory: c,
                    quantity: 1,
                    unit: c === 'ACCOMMODATION' ? 'ROOM' : c === 'TRANSPORT' ? 'TRIP' : 'PAX',
                    resource: {
                      category: c,
                      id: r.id,
                      ...(c === 'TRANSPORT' && vehicleTypeId ? { vehicleTypeId } : {}),
                    },
                  })),
              );
              setSelected([]);
              close();
            }}
          >
            Dùng dịch vụ đã chọn ({selected.length})
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
