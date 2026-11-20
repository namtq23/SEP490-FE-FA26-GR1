import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { SearchableSelect, type SelectOption } from '@/components/common/SearchableSelect/SearchableSelect';
import { tourResourcesService } from '../services/tour-resources.api';
import { SERVICE_CATEGORIES, type ServiceCategory, type TourItemInput } from '../services/tours.types';
import type { CurrentLink } from '../utils/tour-items';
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
  lockedCategory,
  current,
}: {
  dayNumber: number;
  close: () => void;
  add: (items: TourItemInput[]) => void;
  capacity: number;
  single?: boolean;
  /** Đổi NCC cho một dòng đã có loại dịch vụ → chỉ hiện NCC đúng loại đó (vd Lưu trú → NCC lưu trú). */
  lockedCategory?: ServiceCategory | null;
  /** Dòng đang gắn NCC → chọn sẵn NCC và tick sẵn dịch vụ đang dùng. */
  current?: CurrentLink | null;
}) {
  const [category, setCategory] = useState<string>(lockedCategory ?? '');
  // Khoá loại theo dòng; dòng xếp nhầm loại thì bấm "Đổi sang loại khác" để mở khoá.
  const [unlocked, setUnlocked] = useState(false);
  const locked = !unlocked && lockedCategory ? lockedCategory : null;
  const categoryLabel = category ? SERVICE_CATEGORIES[category as ServiceCategory].toLowerCase() : '';
  const [area, setArea] = useState<AreaFilter>({ mode: 'current', province: '' });
  const [supplierId, setSupplierId] = useState(current?.supplierId ?? 0);
  const [selected, setSelected] = useState<number[]>(current?.resourceId ? [current.resourceId] : []);
  const [vehicleTypeId, setVehicleTypeId] = useState(current?.vehicleTypeId ?? 0);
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
  // Tìm ngay trong ô chọn NCC (tên, mã, tên tiếng Trung, địa chỉ) — không cần ô tìm riêng ở trên.
  const toOptions = (text: string): SelectOption[] => {
    const q = normalizeAddress(text);
    return areaSuppliers
      .filter(
        (supplier) =>
          !q ||
          [supplier.code, supplier.name, supplier.chineseName, supplier.address].some((t) =>
            normalizeAddress(t ?? '').includes(q),
          ),
      )
      .map((supplier) => ({
        value: String(supplier.id),
        label: `${supplier.code} · ${supplier.name}`,
        hint: supplier.address ?? undefined,
      }));
  };
  const currentSupplier = areaSuppliers.find((supplier) => supplier.id === supplierId);
  // Dữ liệu cũ chỉ có tên NCC (chưa có id) → tìm NCC theo tên một lần để vẫn chọn sẵn được.
  const [matchedByName, setMatchedByName] = useState(false);
  if (!matchedByName && !supplierId && current?.supplierName && suppliers.data) {
    setMatchedByName(true);
    const byName = suppliers.data.find((supplier) => supplier.name === current.supplierName);
    if (byName) setSupplierId(byName.id);
  }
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
        {(current?.supplierId || current?.supplierName) && (
          <p className={s.current}>
            Đang gắn: <strong>{current.supplierName ?? `NCC #${current.supplierId}`}</strong>
            <span> · đã chọn sẵn bên dưới — đổi NCC hoặc dịch vụ rồi bấm “Dùng dịch vụ đã chọn”</span>
          </p>
        )}
        {locked ? (
          <p className={s.locked}>
            Loại dịch vụ: <strong>{SERVICE_CATEGORIES[locked]}</strong>
            <span> · theo dòng đang đổi — chỉ hiện NCC {SERVICE_CATEGORIES[locked].toLowerCase()}</span>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto p-0"
              onClick={() => setUnlocked(true)}
            >
              Đổi sang loại khác
            </Button>
          </p>
        ) : (
          <label className={s.field}>
            <span>Loại dịch vụ</span>
            <select
              aria-label="Loại NCC"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                chooseSupplier(0);
              }}
            >
              <option value="">Tất cả loại</option>
              {Object.entries(SERVICE_CATEGORIES).map(([key, value]) => (
                <option key={key} value={key}>
                  {value}
                </option>
              ))}
            </select>
          </label>
        )}
        <TourSupplierAreaFilter
          value={area}
          onChange={(value) => {
            setArea(value);
            chooseSupplier(0);
          }}
        />
        <div className={s.field}>
          <span id="tour-supplier-label">Nhà cung cấp</span>
          <SearchableSelect
            aria-describedby="tour-supplier-label"
            value={supplierId ? String(supplierId) : null}
            onChange={(value) => chooseSupplier(value ? Number(value) : 0)}
            queryKey={['tour-supplier-options', category, area, suppliers.dataUpdatedAt]}
            fetchOptions={async (text) => toOptions(text)}
            selectedLabel={
              currentSupplier
                ? `${currentSupplier.code} · ${currentSupplier.name}`
                : supplierId && current?.supplierId === supplierId
                  ? (current.supplierName ?? undefined)
                  : undefined
            }
            placeholder={suppliers.isPending ? 'Đang tải NCC…' : `Chọn NCC (${areaSuppliers.length})`}
            searchPlaceholder="Gõ tên, mã NCC hoặc địa chỉ…"
            emptyText={areaActive ? 'Chưa có NCC phù hợp — thử nới bộ lọc địa bàn.' : 'Không có NCC khớp.'}
            disabled={suppliers.isPending || areaSuppliers.length === 0}
          />
        </div>
        {!suppliers.isPending && !suppliers.error && areaSuppliers.length === 0 && (
          <TourNotice>
            {areaActive
              ? 'Chưa tìm thấy NCC phù hợp. Thử nới bộ lọc địa bàn.'
              : 'Chưa có NCC nào thuộc loại này. Thêm NCC ở màn Nhà cung cấp trước.'}
          </TourNotice>
        )}
        {/* Chỉ 1 NCC: nói rõ là chưa có NCC khác để đổi, thay vì để người dùng tưởng ô chọn bị lỗi. */}
        {!suppliers.isPending &&
          !suppliers.error &&
          !areaActive &&
          category &&
          areaSuppliers.length === 1 && (
            <TourNotice>
              Hệ thống mới có <strong>1 NCC {categoryLabel}</strong> nên chưa có NCC khác để đổi.{' '}
              <Link
                to="/suppliers"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-primary underline underline-offset-2"
              >
                Thêm NCC ở màn Nhà cung cấp
              </Link>{' '}
              (mở tab mới), rồi mở lại hộp này.
            </TourNotice>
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
                  NCC này chưa có dịch vụ chi tiết để chọn. Bổ sung hạng phòng, menu, vé, tuyến xe hoặc visa
                  trong hồ sơ NCC trước.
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
                    supplierName: data.supplier.name,
                    supplierId: data.supplier.id,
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
