import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { tourResourcesService, type SupplierResources } from '../services/tour-resources.api';
import { PICKABLE_SERVICE_CATEGORIES, SERVICE_CATEGORIES, type TourItemInput } from '../services/tours.types';
import {
  areaChoices,
  matchesSupplierArea,
  normalizeAddress,
  type AreaFilter,
} from '../utils/supplier-area';
import { TourSupplierAreaFilter } from './TourSupplierAreaFilter';
import { TourError, TourNotice } from './TourUi';
import s from './TourResourcePicker.module.css';
import { MEAL_TYPE_LABELS, type MealType } from '@/features/suppliers/services/service-item.types';

type ResourceMenu = NonNullable<SupplierResources['resources'][number]['menu']>;

/** Bữa · khách tối thiểu · nội dung menu — cùng dữ liệu tab Dịch vụ của NCC nhà hàng. */
function MenuDetails({ menu }: { menu: ResourceMenu }) {
  const meal = menu.mealType ? MEAL_TYPE_LABELS[menu.mealType.toLowerCase() as MealType] : undefined;
  const facts = [meal, menu.minimumGuests ? `Tối thiểu ${menu.minimumGuests} khách` : undefined].filter(Boolean);
  return (
    <>
      {facts.length > 0 && <span className={s.menuFacts}>{facts.join(' · ')}</span>}
      <span className={s.menuContent}>{menu.content || 'Chưa nhập nội dung menu.'}</span>
    </>
  );
}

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
  const [searchOpen, setSearchOpen] = useState(false);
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
  function chooseSupplier(id: number) {
    setSupplierId(id);
    setSelected([]);
    setVehicleTypeId(0);
    if (id) {
      const picked = (suppliers.data ?? []).find((s) => s.id === id);
      if (picked?.address) {
        const stripPrefix = (s: string) =>
          normalizeAddress(s)
            .replace(/\./g, ' ')
            .replace(/\b(tp|thanh pho|tinh)\b/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
        const normAddr = stripPrefix(picked.address);
        const { provinces } = areaChoices({ mode: 'current', province: '' });
        const matched = [...provinces]
          .sort((a, b) => b.name.length - a.name.length)
          .find((p) => {
            const needle = stripPrefix(p.name);
            return needle.length >= 2 && normAddr.includes(needle);
          });
        if (matched) {
          const stripLocality = (s: string) =>
            stripPrefix(s)
              .replace(/\b(xa|phuong|thi tran|dac khu)\b/g, ' ')
              .replace(/\s+/g, ' ')
              .trim();
          const { localities } = areaChoices({ mode: 'current', province: matched.code });
          const normLocalityAddr = stripLocality(picked.address);
          const matchedLocality = [...localities]
            .sort((a, b) => b.name.length - a.name.length)
            .find((l) => {
              const needle = stripLocality(l.name);
              return needle.length >= 2 && normLocalityAddr.includes(needle);
            });
          setArea({ mode: 'current', province: matched.code, locality: matchedLocality?.code });
        }
      }
    }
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
        <div role="radiogroup" aria-label="Loại NCC" className="flex flex-wrap gap-2">
          {[
            ['', 'Tất cả loại'],
            ...Object.entries(PICKABLE_SERVICE_CATEGORIES),
          ].map(([key, value]) => (
            <label
              key={key || 'all'}
              className="flex cursor-pointer items-center gap-1.5 rounded-md border border-rule px-2.5 py-1.5 text-caption has-[:checked]:border-primary has-[:checked]:bg-primary-wash"
            >
              <input
                type="radio"
                name="tour-resource-category"
                value={key}
                checked={category === key}
                onChange={() => {
                  setCategory(key);
                  chooseSupplier(0);
                  setSearch('');
                }}
                className="accent-primary"
              />
              <span>{value}</span>
            </label>
          ))}
        </div>
        <div className="relative">
          <Input
            aria-label="Tìm NCC cho lịch trình"
            value={search}
            placeholder="Tìm tên, mã NCC hoặc địa chỉ…"
            onFocus={() => setSearchOpen(true)}
            onChange={(e) => {
              setSearch(e.target.value);
              setSearchOpen(true);
              if (supplierId) chooseSupplier(0);
            }}
          />
          {searchOpen && !suppliers.isPending && options.length > 0 && (
            <ul
              role="listbox"
              aria-label="Gợi ý NCC"
              className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-rule bg-sheet p-1 shadow-lg"
            >
              {options.map((supplier) => (
                <li key={supplier.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={supplier.id === supplierId}
                    onClick={() => {
                      chooseSupplier(supplier.id);
                      setSearch(`${supplier.code} · ${supplier.name}`);
                      setSearchOpen(false);
                    }}
                    className="flex w-full flex-col rounded-sm px-2.5 py-1.5 text-left text-table hover:bg-sheet-2"
                  >
                    <span className="font-medium text-ink">
                      {supplier.code} · {supplier.name}
                    </span>
                    {supplier.address && (
                      <span className="truncate text-caption text-ink-3">{supplier.address}</span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        <TourSupplierAreaFilter
          value={area}
          onChange={(value) => {
            setArea(value);
            chooseSupplier(0);
          }}
        />
        {!supplierId && !suppliers.isPending && !suppliers.error && options.length === 0 && (
          <TourNotice>
            {areaActive
              ? 'Chưa tìm thấy NCC phù hợp. Thử nới bộ lọc hoặc tìm theo tên và địa chỉ đã lưu.'
              : 'Không tìm thấy NCC theo bộ lọc hiện tại.'}
          </TourNotice>
        )}
        {searchText && options.length > 0 && (
          <TourNotice>{options.length} NCC phù hợp. Mở danh sách để chọn.</TourNotice>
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
                  <span className={s.resourceText}>
                    <span>{r.name}</span>
                    {r.menu && <MenuDetails menu={r.menu} />}
                  </span>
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
