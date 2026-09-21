import { Badge } from '@/components';
import type { StaffPerformanceItem } from '../../services/report.types';
import styles from './StaffPerformance.module.css';

interface StaffPerformanceProps {
  items: StaffPerformanceItem[];
}

export function StaffPerformance({ items }: StaffPerformanceProps) {
  const getRatingBadge = (rating: StaffPerformanceItem['statusRating']) => {
    switch (rating) {
      case 'excellent':
        return <Badge variant="success">Xuất sắc</Badge>;
      case 'good':
        return <Badge variant="primary">Đạt chuẩn</Badge>;
      case 'needs_improvement':
        return <Badge variant="danger">Cần hỗ trợ</Badge>;
    }
  };

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div>
          <h2 className={styles.title}>Đánh giá Năng suất & Chất lượng Nhập liệu Nhân sự</h2>
          <p className={styles.subtitle}>
            Theo dõi khối lượng công việc, tỷ lệ duyệt ngay lần 1 và thời gian xử lý bình quân
          </p>
        </div>
      </div>

      <div className={styles.tableContainer}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th>Nhân viên</th>
              <th className={styles.numCell}>KS phụ trách</th>
              <th className={styles.numCell}>Đã nhập</th>
              <th className={styles.numCell}>Đã duyệt</th>
              <th className={styles.numCell}>Bị trả về</th>
              <th>Duyệt lần 1 (%)</th>
              <th className={styles.numCell}>TG xử lý/sheet</th>
              <th>Đánh giá</th>
            </tr>
          </thead>
          <tbody>
            {items.map((staff) => (
              <tr key={staff.id}>
                <td>
                  <div className={styles.staffCell}>
                    <div className={styles.avatar}>{staff.avatarText}</div>
                    <div className={styles.staffInfo}>
                      <span className={styles.staffName}>{staff.staffName}</span>
                      <span className={styles.staffEmail}>{staff.staffEmail}</span>
                    </div>
                  </div>
                </td>
                <td className={styles.numCell}>{staff.assignedHotels}</td>
                <td className={styles.numCell}>{staff.submittedSheets}</td>
                <td className={styles.numCell} style={{ color: 'var(--color-success)', fontWeight: 600 }}>
                  {staff.approvedSheets}
                </td>
                <td
                  className={styles.numCell}
                  style={{
                    color: staff.returnedSheets > 1 ? 'var(--color-danger)' : 'var(--color-ink)',
                    fontWeight: staff.returnedSheets > 1 ? 600 : 400,
                  }}
                >
                  {staff.returnedSheets}
                </td>
                <td>
                  <div className={styles.rateCell}>
                    <span className={styles.rateVal}>{staff.firstTimeApprovedRate}%</span>
                    <div className={styles.miniBar}>
                      <div
                        className={styles.miniBarFill}
                        style={{
                          width: `${staff.firstTimeApprovedRate}%`,
                          background:
                            staff.firstTimeApprovedRate < 80
                              ? 'var(--color-danger)'
                              : 'var(--color-success)',
                        }}
                      />
                    </div>
                  </div>
                </td>
                <td className={styles.numCell}>{staff.avgEntryHours} giờ</td>
                <td>{getRatingBadge(staff.statusRating)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
