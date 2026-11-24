import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { today } from '@/lib/clock';
import type { VisaPriceInput } from './visa-price.types';
import s from './VisaPricing.module.css';
export function VisaPriceForm({
  initial,
  pending,
  onSave,
  onCancel,
}: {
  initial?: VisaPriceInput;
  pending: boolean;
  onSave: (input: VisaPriceInput) => void;
  onCancel: () => void;
}) {
  const [v, set] = useState<VisaPriceInput>(
    initial ?? {
      name: '',
      region: '',
      unitPrice: 0,
      currencyCode: 'USD',
      validFrom: today(),
      validUntil: null,
    },
  );
  return (
    <form
      aria-label="Nhập giá visa"
      className={s.card}
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ ...v, name: v.name.trim(), region: v.region.trim() });
      }}
    >
      <h2>{initial ? 'Nội dung giá visa' : 'Thêm giá visa nội bộ'}</h2>
      <div className={s.grid}>
        <label>
          Tên dịch vụ / loại visa
          <input
            required
            maxLength={2000}
            value={v.name}
            onChange={(e) => set({ ...v, name: e.target.value })}
          />
        </label>
        <label>
          Khu vực áp dụng
          <input
            required
            maxLength={2000}
            value={v.region}
            onChange={(e) => set({ ...v, region: e.target.value })}
          />
        </label>
        <label>
          Giá bán / người
          <input
            required
            type="number"
            min="0"
            step="0.01"
            value={v.unitPrice}
            onChange={(e) => set({ ...v, unitPrice: Number(e.target.value) })}
          />
        </label>
        <label>
          Tiền tệ
          <select
            value={v.currencyCode}
            onChange={(e) => set({ ...v, currencyCode: e.target.value as 'USD' | 'VND' })}
          >
            <option>USD</option>
            <option>VND</option>
          </select>
        </label>
        <label>
          Áp dụng từ
          <input
            required
            type="date"
            value={v.validFrom}
            onChange={(e) => set({ ...v, validFrom: e.target.value })}
          />
        </label>
        <label>
          Đến ngày (bỏ trống nếu chưa kết thúc)
          <input
            type="date"
            min={v.validFrom}
            value={v.validUntil ?? ''}
            onChange={(e) => set({ ...v, validUntil: e.target.value || null })}
          />
        </label>
      </div>
      <p className={s.muted}>
        Lưu nháp chưa đưa giá vào sử dụng. Sau khi kiểm tra, gửi quản lý duyệt. Để thay giá đã duyệt, tạo mức
        giá mới; giá trên các phiếu cũ giữ nguyên.
      </p>
      <div className={s.actions}>
        <Button disabled={pending}>Lưu nháp</Button>
        <Button type="button" variant="outline" disabled={pending} onClick={onCancel}>
          Huỷ
        </Button>
      </div>
    </form>
  );
}
