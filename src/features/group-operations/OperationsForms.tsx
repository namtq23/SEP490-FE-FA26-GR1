import { useState, type FormEvent } from 'react';
import { Button } from '@/components/ui/button';
import type { Detail, Rate, Staff } from './types';
import s from './operations-styles';
import { GuestEditor } from './GuestEditor';
type Save = (path: string, input: object) => Promise<unknown>;
const values = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault();
  return new FormData(e.currentTarget);
};
export function GuestForm({ group, save, pending }: { group: Detail; save: Save; pending: boolean }) {
  const [message, setMessage] = useState('');
  const [formKey, setFormKey] = useState(0);
  const blocked =
    group.canSell ||
    !group.requests.some((req) => req.kind === 'VISA' && ['ACCEPTED', 'NEEDS_INFO'].includes(req.status));
  return (
    <details className={s.card}>
      <summary>Thêm khách vào đoàn</summary>
      <GuestEditor
        key={formKey}
        group={group}
        pending={pending || blocked}
        save={(input) => save(`/group-operations/${group.id}/guests`, input)}
        onSaved={() => {
          setMessage('Đã thêm khách.');
          setFormKey((k) => k + 1);
        }}
      />
      {message && (
        <p role="status" className={s.notice}>
          {message}
        </p>
      )}
    </details>
  );
}
export function RequestForm({
  group,
  staff,
  save,
  pending,
}: {
  group: Detail;
  staff: Staff[];
  rates: Rate[];
  save: Save;
  pending: boolean;
}) {
  if (group.requests.some((r) => r.kind === 'VISA')) return null;
  return (
    <>
      <p>
        Giao cho một nhân viên cụ thể, hoặc để mở cho cả bộ phận Xe–Visa. Lưu nháp rồi bấm Gửi yêu cầu trên
        phiếu.
      </p>
      <form
        className={s.form}
        onSubmit={async (e) => {
          const form = e.currentTarget;
          const f = values(e);
          const result = await save(`/group-operations/${group.id}/requests`, {
            kind: 'VISA',
            assignedTo: Number(f.get('assigned')) || null,
            details: {
              title: f.get('title'),
              deadline: f.get('deadline'),
              requirements: f.get('requirements'),
              rateId: null,
              guestIds: [],
              route: String(f.get('route') ?? ''),
              vehicle: String(f.get('vehicle') ?? ''),
              passengerCount: Number(f.get('count')) || 1,
            },
          });
          if (result) form.reset();
        }}
      >
        <label>
          Người phụ trách
          <select name="assigned" defaultValue="">
            <option value="">Để mở: ai trong bộ phận Xe–Visa nhận trước thì làm</option>
            {staff.map((v) => (
              <option key={v.id} value={v.id}>
                {v.lastName} {v.firstName} · {v.employeeCode}
              </option>
            ))}
          </select>
        </label>
        <label>
          Tiêu đề
          <input name="title" defaultValue={`Visa · ${group.name}`} required maxLength={200} />
        </label>
        <label>
          Hạn cần hoàn thành
          <input name="deadline" type="date" required />
        </label>
        <label className={s.wide}>
          Yêu cầu cụ thể
          <textarea name="requirements" maxLength={4000} />
        </label>
        <Button disabled={pending}>Lưu phiếu nháp</Button>
      </form>
    </>
  );
}
export function RateForm({ save, pending }: { save: Save; pending: boolean }) {
  return (
    <details className={s.card}>
      <summary>Thêm giá visa nội bộ</summary>
      <form
        className={s.form}
        onSubmit={(e) => {
          const f = values(e);
          void save('/group-operations/visa-rates', {
            name: f.get('name'),
            region: f.get('region'),
            unitPrice: Number(f.get('price')),
            currencyCode: f.get('currency'),
            validFrom: f.get('from'),
            validUntil: f.get('until') || null,
          });
        }}
      >
        <label>
          Loại visa / dịch vụ
          <input name="name" required />
        </label>
        <label>
          Khu vực
          <input name="region" required />
        </label>
        <label>
          Giá bán / người
          <input name="price" type="number" min="0" step="0.01" required />
        </label>
        <label>
          Tiền tệ
          <select name="currency">
            <option>USD</option>
            <option>VND</option>
          </select>
        </label>
        <label>
          Áp dụng từ
          <input name="from" type="date" required />
        </label>
        <label>
          Đến ngày (bỏ trống: quanh năm)
          <input name="until" type="date" />
        </label>
        <Button disabled={pending}>Thêm mức giá</Button>
      </form>
      <p className={s.muted}>
        Giá đã dùng trên phiếu được giữ nguyên khi bổ sung mức giá mới. Bảng này là giá bán, chưa dùng để tính
        lợi nhuận visa.
      </p>
    </details>
  );
}
