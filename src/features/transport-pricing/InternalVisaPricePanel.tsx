import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { httpClient } from '@/lib/http-client';
import { today } from '@/lib/clock';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { Button } from '@/components/ui/button';
import { VisaPriceForm } from './VisaPriceForm';
import type { VisaPrice, VisaPriceInput } from './visa-price.types';
import { visaStatusLabels } from './visa-price.types';
import type { PricingSection } from './TransportPricingWorkspace';
import s from './VisaPricing.module.css';
const eventLabels: Record<string, string> = {
  CREATED: 'Tạo nháp',
  UPDATED: 'Cập nhật',
  SUBMITTED: 'Gửi duyệt',
  APPROVED: 'Đã duyệt',
  RETURNED: 'Trả lại',
};
export function InternalVisaPricePanel({ section }: { section: PricingSection }) {
  const { user, can, codes } = usePermissions();
  const actor = Number(user?.id);
  const manager =
    ['manager', 'department_head'].includes(user?.role ?? '') &&
    (codes ? codes.includes('price_sheet.approve') : can('approvals.approve'));
  const editable = can('price_sheets.edit');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [date, setDate] = useState(today());
  const [selected, setSelected] = useState<number | null>(null);
  const [form, setForm] = useState<{ id?: number; revision?: number; initial?: VisaPriceInput } | null>(null);
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const cache = useQueryClient();
  const key = ['internal-visa-rates', user?.id];
  const query = useQuery({
    queryKey: key,
    queryFn: () => httpClient.get<VisaPrice[]>('/internal-visa-rates'),
    refetchInterval: 15000,
  });
  const detail = useQuery({
    queryKey: [...key, selected],
    queryFn: () => httpClient.get<VisaPrice>(`/internal-visa-rates/${selected}`),
    enabled: !!selected,
  });
  const mutation = useMutation({
    mutationFn: ({ method, path, body }: { method: 'post' | 'patch'; path: string; body: object }) =>
      httpClient[method]<VisaPrice>(path, body),
    onSuccess: async () => {
      await Promise.all([
        cache.invalidateQueries({ queryKey: ['internal-visa-rates'] }),
        cache.invalidateQueries({ queryKey: ['group-operations'] }),
      ]);
    },
  });
  const execute = async (method: 'post' | 'patch', path: string, body: object, message: string) => {
    setError('');
    setSuccess('');
    try {
      const result = await mutation.mutateAsync({ method, path, body });
      setSuccess(message);
      setSelected(result.id);
      return result;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không lưu được');
      return null;
    }
  };
  const rows = (query.data ?? [])
    .filter((v) =>
      section === 'approvals'
        ? v.status === 'PENDING'
        : section === 'catalog'
          ? v.status === 'APPROVED' && v.validFrom <= date && (!v.validUntil || v.validUntil >= date)
          : status === 'ALL' || v.status === status,
    )
    .filter((v) => `${v.name} ${v.region}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const active = detail.data;
  const act = async (action: 'SUBMIT' | 'APPROVE' | 'RETURN') => {
    if (!active || !note.trim()) return;
    const result = await execute(
      'post',
      `/internal-visa-rates/${active.id}/review`,
      { action, revision: active.revision, note: note.trim() },
      action === 'SUBMIT'
        ? 'Đã gửi quản lý duyệt'
        : action === 'APPROVE'
          ? 'Đã duyệt giá visa — có thể sử dụng'
          : 'Đã trả lại để nhân viên bổ sung',
    );
    if (result) setNote('');
  };
  const open = (v: VisaPrice) => {
    setSelected(v.id);
    setNote('');
    setError('');
    setSuccess('');
  };
  const save = async (input: VisaPriceInput) => {
    if (!form) return;
    const result = await execute(
      form.id ? 'patch' : 'post',
      form.id ? `/internal-visa-rates/${form.id}` : '/internal-visa-rates',
      form.id ? { revision: form.revision, input } : input,
      'Đã lưu nháp, chưa đưa giá vào sử dụng',
    );
    if (result) setForm(null);
  };
  return (
    <div className={s.page}>
      <section className={s.card}>
        <div className={s.toolbar}>
          <div>
            <h2>
              {section === 'sheets'
                ? 'Giá visa của công ty'
                : section === 'approvals'
                  ? 'Giá visa chờ quản lý duyệt'
                  : 'Giá visa đã duyệt theo ngày dùng'}
            </h2>
            <p className={s.muted}>
              Nháp → Gửi duyệt → Quản lý duyệt / trả lại. Chỉ giá đã duyệt được chọn cho đoàn.
            </p>
          </div>
          {section === 'sheets' && editable && (
            <Button
              onClick={() => {
                setForm({});
                setError('');
                setSuccess('');
              }}
            >
              Thêm giá visa
            </Button>
          )}
        </div>
        <div className={s.toolbar}>
          <label>
            Tìm loại visa hoặc khu vực
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tên dịch vụ, khu vực…"
            />
          </label>
          {section === 'sheets' && (
            <label>
              Trạng thái
              <select
                aria-label="Trạng thái giá visa"
                value={status}
                onChange={(e) => setStatus(e.target.value)}
              >
                <option value="ALL">Tất cả</option>
                {Object.entries(visaStatusLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label} ({query.data?.filter((v) => v.status === value).length ?? 0})
                  </option>
                ))}
              </select>
            </label>
          )}
          {section === 'catalog' && (
            <label>
              Ngày dùng
              <input type="date" required value={date} onChange={(e) => setDate(e.target.value || today())} />
            </label>
          )}
          <Button variant="outline" onClick={() => void cache.invalidateQueries({ queryKey: key })}>
            Làm mới
          </Button>
        </div>
        {query.error && (
          <p role="alert" className={s.error}>
            {query.error.message}
          </p>
        )}
        {query.isPending && <p role="status">Đang tải giá visa…</p>}
        <div className={s.table}>
          <table>
            <thead>
              <tr>
                <th>Dịch vụ / khu vực</th>
                <th>Giá bán / người</th>
                <th>Hiệu lực</th>
                <th>Trạng thái</th>
                <th>{section === 'catalog' ? 'Người duyệt' : 'Người nhập'}</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((v) => (
                <tr key={v.id}>
                  <td>
                    <strong>{v.name}</strong>
                    <p className={s.muted}>{v.region}</p>
                    {v.status === 'RETURNED' && <p>Lý do: {v.reviewNote}</p>}
                  </td>
                  <td>
                    {v.unitPrice.toLocaleString('vi-VN')} {v.currencyCode}
                  </td>
                  <td>
                    {v.validFrom}
                    <br />
                    {v.validUntil ?? 'Chưa có ngày kết thúc'}
                  </td>
                  <td>
                    <span className={s.badge}>{visaStatusLabels[v.status]}</span>
                  </td>
                  <td>{section === 'catalog' ? v.approvedByName : v.createdByName}</td>
                  <td>
                    <Button size="sm" variant="outline" onClick={() => open(v)}>
                      {section === 'approvals' && manager ? 'Mở duyệt' : 'Chi tiết / lịch sử'}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {!query.isPending && !rows.length && !query.error && (
          <p className={s.muted}>
            {section === 'approvals'
              ? 'Không có giá visa chờ duyệt.'
              : section === 'catalog'
                ? 'Chưa có giá visa đã duyệt khớp ngày dùng.'
                : 'Chưa có giá visa theo bộ lọc. Nhập giá và gửi quản lý duyệt để đưa vào sử dụng.'}
          </p>
        )}
      </section>
      {error && (
        <p role="alert" className={s.error}>
          {error}
        </p>
      )}
      {success && (
        <p role="status" className={s.card}>
          {success}
        </p>
      )}
      {form && (
        <VisaPriceForm
          key={`${form.id ?? 'new'}-${form.revision ?? 0}-${selected ?? ''}-${form.initial?.unitPrice ?? ''}`}
          initial={form.initial}
          pending={mutation.isPending}
          onCancel={() => setForm(null)}
          onSave={(input) => void save(input)}
        />
      )}
      {detail.error && (
        <p role="alert" className={s.error}>
          {detail.error.message}
        </p>
      )}
      {active && selected && (
        <section className={s.card} aria-label="Chi tiết giá visa">
          <div className={s.toolbar}>
            <h2>
              {active.name} · {visaStatusLabels[active.status]}
            </h2>
            <Button
              variant="outline"
              onClick={() => {
                setSelected(null);
                setNote('');
              }}
            >
              Đóng chi tiết
            </Button>
          </div>
          <p>
            {active.region} · {active.unitPrice.toLocaleString('vi-VN')} {active.currencyCode}/người ·{' '}
            {active.validFrom} → {active.validUntil ?? 'chưa có ngày kết thúc'}
          </p>
          <p className={s.muted}>
            Người nhập: {active.createdByName}
            {active.approvedBy ? ` · Người duyệt: ${active.approvedByName}` : ''}
          </p>
          {active.reviewNote && <p>Căn cứ duyệt / trả lại: {active.reviewNote}</p>}
          {section !== 'catalog' && (
            <>
              <div className={s.actions}>
                {editable && active.createdBy === actor && ['DRAFT', 'RETURNED'].includes(active.status) && (
                  <Button
                    variant="outline"
                    onClick={() => setForm({ id: active.id, revision: active.revision, initial: active })}
                  >
                    Sửa giá
                  </Button>
                )}
                {editable && active.status === 'APPROVED' && (
                  <Button
                    variant="outline"
                    onClick={() => setForm({ initial: { ...active, validFrom: today() } })}
                  >
                    Tạo mức giá mới
                  </Button>
                )}
              </div>
              {((active.createdBy === actor && ['DRAFT', 'RETURNED'].includes(active.status)) ||
                (manager && active.createdBy !== actor && active.status === 'PENDING')) && (
                <>
                  <label>
                    Căn cứ gửi duyệt / duyệt / trả lại (bắt buộc)
                    <textarea
                      maxLength={2000}
                      rows={3}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  </label>
                  <div className={s.actions}>
                    {active.createdBy === actor && ['DRAFT', 'RETURNED'].includes(active.status) && (
                      <Button
                        disabled={mutation.isPending || !note.trim()}
                        onClick={() => void act('SUBMIT')}
                      >
                        Gửi quản lý duyệt
                      </Button>
                    )}
                    {manager && active.createdBy !== actor && active.status === 'PENDING' && (
                      <>
                        <Button
                          disabled={mutation.isPending || !note.trim()}
                          onClick={() => void act('APPROVE')}
                        >
                          Duyệt giá visa
                        </Button>
                        <Button
                          variant="outline"
                          disabled={mutation.isPending || !note.trim()}
                          onClick={() => void act('RETURN')}
                        >
                          Trả lại
                        </Button>
                      </>
                    )}
                  </div>
                </>
              )}
              {active.createdBy === actor && active.status === 'PENDING' && (
                <p className={s.muted}>
                  Đã gửi duyệt, nội dung tạm khóa. Người nhập không tự duyệt giá của mình.
                </p>
              )}
            </>
          )}
          <h3>Lịch sử xử lý</h3>
          {active.events?.map((e) => (
            <div key={e.id} className={s.event}>
              <p className={s.muted}>
                {eventLabels[e.event] ?? e.event} · {e.actorName} ·{' '}
                {new Date(e.createdAt).toLocaleString('vi-VN')}
              </p>
              {e.note}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
