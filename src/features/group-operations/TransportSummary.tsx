import type { Details } from './types';
import s from './operations-styles';
export function TransportSummary({ details }: { details: Details }) {
  if (!details.transportLines?.length)
    return (
      <p>
        {details.route} · {details.vehicle} · {details.passengerCount} khách{' '}
        <span className={s.muted}>(Phiếu cũ chưa liên kết dòng xe báo giá)</span>
      </p>
    );
  return (
    <div>
      <p>
        Nguồn: {details.transportSource?.quotationNumber} · v{details.transportSource?.versionNumber} ·{' '}
        {details.passengerCount} khách
      </p>
      <div className={s.table}>
        <table>
          <thead>
            <tr>
              <th>Ngày / dịch vụ đã chốt</th>
              <th>Số lượng</th>
              <th>Đón / trả</th>
            </tr>
          </thead>
          <tbody>
            {details.transportLines.map((l) => (
              <tr key={l.quotationItemId}>
                <td>
                  {l.serviceDate ?? 'Chưa gán ngày'} · {l.name}
                  <p className={s.muted}>
                    {l.routeName ?? 'Chưa liên kết tuyến'} ·{' '}
                    {l.vehicleTypeName ?? 'Chưa có loại xe từ danh mục'}
                    {l.supplierName ? ' · ' + l.supplierName : ''}
                  </p>
                </td>
                <td>
                  {l.quantity} {l.unit} × {l.occurrenceCount} lần
                </td>
                <td>
                  {l.pickupTime} · {l.pickupPoint} → {l.dropoffPoint}
                  <p className={s.muted}>{l.note}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={s.muted}>
        Thông tin lấy từ báo giá đã chốt. Phiếu chỉ điều phối thực hiện, không cộng thêm tiền.
      </p>
    </div>
  );
}
