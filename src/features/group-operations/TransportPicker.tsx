import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { httpClient } from '@/lib/http-client';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { TransportAssignment, TransportOptions } from './types';
import s from './operations-styles';
export function TransportPicker({
  groupId,
  value,
  onChange,
  pending = false,
}: {
  groupId: number;
  value: TransportAssignment[];
  onChange: (value: TransportAssignment[]) => void;
  pending?: boolean;
}) {
  const { user } = usePermissions();
  const query = useQuery({
    queryKey: ['group-transport-options', user?.id, groupId],
    queryFn: () => httpClient.get<TransportOptions>(`/group-operations/${groupId}/transport-options`),
  });
  const patch = (id: number, changes: Partial<TransportAssignment>) =>
    onChange(value.map((a) => (a.quotationItemId === id ? { ...a, ...changes } : a)));
  return (
    <fieldset className={`${s.card} ${s.wide}`} disabled={pending}>
      <legend>Xe đã chốt trong báo giá</legend>
      {query.isPending && <p>Đang lấy các dòng xe…</p>}
      {query.error && (
        <div role="alert">
          <p>{query.error.message}</p>
          <Button type="button" variant="outline" onClick={() => void query.refetch()}>
            Thử lại
          </Button>
        </div>
      )}
      {query.data && (
        <>
          <p>
            {query.data.quotationNumber} · v{query.data.versionNumber} · {query.data.passengerCount} khách
            theo báo giá
          </p>
          <p className={s.muted}>
            Chọn một hoặc nhiều dòng xe đang tính trong báo giá. Số lượng, đơn vị và số lần giữ nguyên; chỉ bổ
            sung giờ và điểm đón/trả. Không phát sinh thêm tiền tour.
          </p>
          {query.data.lines.length === 0 && (
            <p role="status">
              Báo giá chưa có dòng xe đang áp dụng. Bổ sung xe vào một phiên bản báo giá mới và chốt trước;
              phiếu điều phối không thay thế việc báo giá.
            </p>
          )}
          {query.data.lines.map((line) => {
            const selected = value.find((a) => a.quotationItemId === line.quotationItemId);
            return (
              <section className={s.card} key={line.quotationItemId}>
                <label className={s.inline}>
                  <input
                    type="checkbox"
                    checked={!!selected}
                    aria-label={`Chọn dòng xe ${line.quotationItemId}`}
                    onChange={(e) =>
                      onChange(
                        e.target.checked
                          ? [
                              ...value,
                              {
                                quotationItemId: line.quotationItemId,
                                pickupTime: '',
                                pickupPoint: '',
                                dropoffPoint: '',
                                note: '',
                              },
                            ]
                          : value.filter((a) => a.quotationItemId !== line.quotationItemId),
                      )
                    }
                  />
                  <strong>
                    {line.dayNumber ? 'Ngày ' + line.dayNumber : 'Chưa gán ngày'} · {line.name}
                  </strong>
                </label>
                <p>
                  {line.serviceDate ?? 'Chưa có ngày dùng'} · {line.quantity} {line.unit} ×{' '}
                  {line.occurrenceCount} lần
                </p>
                <p className={s.muted}>
                  Tuyến: {line.routeName ?? 'Chưa liên kết tuyến cụ thể'} · Loại xe:{' '}
                  {line.vehicleTypeName ?? 'Chưa có loại xe từ danh mục'}
                  {line.supplierName ? ' · NCC: ' + line.supplierName : ''}
                </p>
                {selected && (
                  <div className={s.form}>
                    <label>
                      Giờ đón
                      <input
                        type="time"
                        required
                        value={selected.pickupTime}
                        aria-label={`Giờ đón dòng ${line.quotationItemId}`}
                        onChange={(e) => patch(line.quotationItemId, { pickupTime: e.target.value })}
                      />
                    </label>
                    <label>
                      Điểm đón
                      <input
                        required
                        maxLength={500}
                        value={selected.pickupPoint}
                        aria-label={`Điểm đón dòng ${line.quotationItemId}`}
                        onChange={(e) => patch(line.quotationItemId, { pickupPoint: e.target.value })}
                      />
                    </label>
                    <label>
                      Điểm trả
                      <input
                        required
                        maxLength={500}
                        value={selected.dropoffPoint}
                        aria-label={`Điểm trả dòng ${line.quotationItemId}`}
                        onChange={(e) => patch(line.quotationItemId, { dropoffPoint: e.target.value })}
                      />
                    </label>
                    <label>
                      Lưu ý riêng
                      <textarea
                        maxLength={1000}
                        value={selected.note}
                        aria-label={`Lưu ý dòng ${line.quotationItemId}`}
                        onChange={(e) => patch(line.quotationItemId, { note: e.target.value })}
                      />
                    </label>
                  </div>
                )}
              </section>
            );
          })}
          {!value.length && query.data.lines.length > 0 && (
            <p className={s.muted}>Chọn ít nhất một dòng xe để lưu phiếu.</p>
          )}
          {value.some((a) => !query.data?.lines.some((l) => l.quotationItemId === a.quotationItemId)) && (
            <p role="alert">Có dòng đã chọn không còn trong nguồn. Kiểm tra lại báo giá trước khi lưu.</p>
          )}
        </>
      )}
    </fieldset>
  );
}
