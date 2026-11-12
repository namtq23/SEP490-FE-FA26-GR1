import { ArrowDown, ArrowUp, Trash2, Building2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SERVICE_CATEGORIES, type TourItemInput } from '../services/tours.types';
import s from './TourItemEditor.module.css';

export function TourItemEditor({
  items,
  onChange,
  disabled,
  onChooseResource,
}: {
  items: TourItemInput[];
  onChange: (items: TourItemInput[]) => void;
  disabled: boolean;
  onChooseResource?: (index: number) => void;
}) {
  const patch = (index: number, value: Partial<TourItemInput>) =>
    onChange(items.map((i, n) => (n === index ? { ...i, ...value } : i)));
  const move = (index: number, direction: number) => {
    const next = [...items];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    onChange(next);
  };
  return (
    <div className={s.wrapper}>
      <table className={s.table}>
        <thead>
          <tr>
            <th>Loại dịch vụ</th>
            <th>Địa điểm / dịch vụ dự kiến</th>
            <th>SL</th>
            <th>Đơn vị</th>
            <th>Thứ tự</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item, index) => (
            <tr key={index}>
              <td>
                <select
                  aria-label={`Loại dịch vụ ${index + 1}`}
                  disabled={disabled}
                  value={item.serviceCategory ?? ''}
                  onChange={(e) =>
                    patch(index, {
                      serviceCategory: (e.target.value || null) as TourItemInput['serviceCategory'],
                    })
                  }
                >
                  <option value="">Chưa phân loại</option>
                  {Object.entries(SERVICE_CATEGORIES).map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </td>
              <td>
                <Input
                  aria-label={`Dịch vụ ${index + 1}`}
                  required
                  maxLength={4000}
                  disabled={disabled}
                  value={item.description}
                  placeholder="Tên địa điểm và dịch vụ"
                  onChange={(e) => patch(index, { description: e.target.value })}
                />
              </td>
              <td>
                <Input
                  aria-label={`Số lượng dịch vụ ${index + 1}`}
                  type="number"
                  min="0.01"
                  max="9999999999.99"
                  step="0.01"
                  disabled={disabled}
                  value={item.quantity ?? ''}
                  onChange={(e) =>
                    patch(index, { quantity: e.target.value === '' ? null : Number(e.target.value) })
                  }
                />
              </td>
              <td>
                <Input
                  aria-label={`Đơn vị dịch vụ ${index + 1}`}
                  maxLength={50}
                  disabled={disabled}
                  value={item.unit ?? ''}
                  placeholder="phòng/đêm…"
                  onChange={(e) => patch(index, { unit: e.target.value || null })}
                />
              </td>
              <td>
                <div className={s.actions}>
                  {onChooseResource && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Đổi NCC cho dịch vụ ${index + 1}`}
                      disabled={disabled}
                      onClick={() => onChooseResource(index)}
                    >
                      <Building2 />
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Đưa dịch vụ ${index + 1} lên`}
                    disabled={disabled || index === 0}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowUp />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Đưa dịch vụ ${index + 1} xuống`}
                    disabled={disabled || index === items.length - 1}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowDown />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Xoá dịch vụ ${index + 1}`}
                    disabled={disabled}
                    onClick={() => onChange(items.filter((_, n) => n !== index))}
                  >
                    <Trash2 />
                  </Button>
                </div>
              </td>
            </tr>
          ))}
          {!items.length && (
            <tr>
              <td colSpan={5}>
                Chưa có dịch vụ. Thêm lưu trú, nhà hàng, cảnh điểm, xe hoặc visa cho ngày này.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
