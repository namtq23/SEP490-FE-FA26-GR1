import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { tourResourcesService } from '../services/tour-resources.api';
import { PICKABLE_SERVICE_CATEGORIES, SERVICE_CATEGORIES, type TourItemInput } from '../services/tours.types';
import {
  hasSampleSupplierArea,
  matchesSupplierArea,
  normalizeAddress,
  type AreaFilter,
} from '../utils/supplier-area';
import { TourSupplierAreaFilter } from './TourSupplierAreaFilter';
import { TourError, TourNotice } from './TourUi';
import s from './TourResourcePicker.module.css';
export function TourResourcePicker({
  dayNumber,
  close,
  add,
  capacity,
  single = false,
}: {
  dayNumber: number;
  close: () => void;
  add: (items: TourItemInput[]) => void;
  capacity: number;
  single?: boolean;
}) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState<AreaFilter>({ mode: 'current', province: '' });
  const [supplierId, setSupplierId] = useState(0);
  const [selected, setSelected] = useState<number[]>([]);
  const [vehicleTypeId, setVehicleTypeId] = useState(0);
  const areaActive = Boolean(area.province);
  const suppliers = useQuery({
    queryKey: ['tour-supplier-choices', category],
    queryFn: () => tourResourcesService.suppliers(category),
  });
  const resources = useQuery({
    queryKey: ['tour-resource-choices', supplierId],
    queryFn: () => tourResourcesService.resources(supplierId),
    enabled: !!supplierId,
  });
  const data = resources.data;
  const areaSuppliers = useMemo(
    () => (suppliers.data ?? []).filter((supplier) => !areaActive || matchesSupplierArea(supplier, area)),
    [suppliers.data, areaActive, area],
  );
  const searchText = normalizeAddress(search);
  const options = areaSuppliers.filter((supplier) => {
    if (!searchText) return true;
    return [supplier.code, supplier.name, supplier.chineseName, supplier.address].some((text) =>
      normalizeAddress(text ?? '').includes(searchText),
    );
  });
  const currentSupplier = options.find((supplier) => supplier.id === supplierId);
  function chooseSupplier(id: number) {
    setSupplierId(id);
    setSelected([]);
    setVehicleTypeId(0);
  }
  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <SheetContent size="drawer" className={s.sheet}>
        <SheetHeader className="p-0 pr-8">
          <SheetTitle>
            {single ? 'Đổi dịch vụ NCC' : 'Thêm dịch vụ NCC'} · Ngày {dayNumber}
          </SheetTitle>
          <SheetDescription>Chọn nhà cung cấp và dịch vụ dự kiến cho ngày này.</SheetDescription>
        </SheetHeader>
        <div className={s.filters}>
          <Input
            aria-label="Tìm NCC cho lịch trình"
            value={search}
            placeholder="Tìm tên, mã NCC hoặc địa chỉ…"
            onChange={(e) => {
              setSearch(e.target.value);
              chooseSupplier(0);
            }}
          />
          <select
            aria-label="Loại NCC"
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              chooseSupplier(0);
            }}
          >
            <option value="">Tất cả loại</option>
            {Object.entries(PICKABLE_SERVICE_CATEGORIES).map(([key, value]) => (
              <option key={key} value={key}>
                {value}
              </option>
            ))}
          </select>
        </div>
        <TourSupplierAreaFilter
          value={area}
          onChange={(value) => {
            setArea(value);
            chooseSupplier(0);
          }}
        />
        <select
          aria-label="Nhà cung cấp cho ngày tour"
          value={supplierId || ''}
          onChange={(e) => chooseSupplier(Number(e.target.value))}
          disabled={!category || suppliers.isPending || options.length === 0}
        >
          <option value="">{suppliers.isPending ? 'Đang tải NCC…' : 'Chọn NCC'}</option>
          {options.map((supplier) => (
            <option key={supplier.id} value={supplier.id}>
              {supplier.code} · {supplier.name}
            </option>
          ))}
        </select>
        {category && !suppliers.isPending && !suppliers.error && options.length === 0 && (
          <TourNotice>
            {areaActive
              ? 'Chưa tìm thấy NCC phù hợp. Thử nới bộ lọc hoặc tìm theo tên và địa chỉ đã lưu.'
              : 'Không tìm thấy NCC theo bộ lọc hiện tại.'}
          </TourNotice>
        )}
        {searchText && options.length > 0 && (
          <TourNotice>{options.length} NCC phù hợp. Mở danh sách để chọn.</TourNotice>
        )}
        {currentSupplier?.address && (
          <TourNotice>
            {currentSupplier.address}
            {areaActive &&
              hasSampleSupplierArea(currentSupplier) &&
              ' · Dùng địa bàn mẫu của điểm tham quan Tràng An'}
          </TourNotice>
        )}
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
                  NCC này chưa có dịch vụ chi tiết để chọn. Bổ sung hạng phòng, menu, vé hoặc tuyến xe trong hồ
                  sơ NCC trước.
                </p>
              )}
            </div>
            <TourNotice>
              Chọn dịch vụ rồi lưu ngày. Số lượng và giá của đoàn được xác định khi lập báo giá.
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
                    quantity: null,
                    unit: c === 'ACCOMMODATION' ? 'ROOM' : c === 'TRANSPORT' ? 'TRIP' : 'PAX',
                    resource: {
                      category: c,
                      id: r.id,
                      ...(c === 'TRANSPORT' && vehicleTypeId ? { vehicleTypeId } : {}),
                    },
                  })),
              );
            }}
          >
            {single ? 'Dùng dịch vụ đã chọn' : `Thêm vào ngày ${dayNumber} (${selected.length})`}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
