import { Badge } from '@/components';
import type { ExceptionAuditItem } from '../../services/report.types';
import styles from './ExceptionSummaryTable.module.css';

interface ExceptionSummaryTableProps {
  items: ExceptionAuditItem[];
}

export function ExceptionSummaryTable({ items }: ExceptionSummaryTableProps) {
  const getImpactBadge = (impact: ExceptionAuditItem['impactScore']) => {
    switch (impact) {
      case 'high':
        return <Badge variant="danger">Tác động lớn</Badge>;
      case 'medium':
        return <Badge variant="warning">Trung bình</Badge>;
      case 'low':
        return <Badge variant="default">Thấp</Badge>;
    }
  };

  if (items.length === 0) {
    return (
      <div className={styles.tableWrap}>
        <div className={styles.emptyMsg}>
          Không có dữ liệu ngoại lệ giá được tìm thấy.
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Mã ngoại lệ</th>
              <th>Khách sạn & Hạng phòng</th>
              <th>Phân khúc áp dụng</th>
              <th>Chiết khấu thêm</th>
              <th>Lý do & Căn cứ kinh doanh</th>
              <th>Người duyệt</th>
              <th>Hiệu lực</th>
              <th>Mức độ tác động</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td className={styles.codeCell}>{item.exceptionCode}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{item.hotelName}</div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                    {item.roomType}
                  </div>
                </td>
                <td>{item.segmentName}</td>
                <td style={{ color: 'var(--color-accent)', fontWeight: 700 }}>
                  -{item.discountRate}%
                </td>
                <td className={styles.reasonCell}>{item.reason}</td>
                <td>
                  <div style={{ fontSize: 'var(--text-sm)', fontWeight: 500 }}>
                    {item.approvedBy}
                  </div>
                  <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                    {item.approvedAt}
                  </div>
                </td>
                <td style={{ fontSize: 'var(--text-xs)', whiteSpace: 'nowrap' }}>
                  {item.effectiveFrom} → {item.effectiveTo}
                </td>
                <td>{getImpactBadge(item.impactScore)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
