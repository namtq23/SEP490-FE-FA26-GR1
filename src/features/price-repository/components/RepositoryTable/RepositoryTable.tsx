import type { PriceRepositoryItem } from '../../services/priceRepository.types';
import { Badge } from '@/components';
import type { BadgeVariant } from '@/components';
import type { Id } from '@/types/common';
import styles from './RepositoryTable.module.css';

interface RepositoryTableProps {
  items: PriceRepositoryItem[];
  loading?: boolean;
  onViewMatrix: (item: PriceRepositoryItem) => void;
  onViewHistory: (hotelId: Id, hotelName: string) => void;
}

const STATUS_CONFIG: Record<string, { label: string; variant: BadgeVariant }> = {
  active: { label: 'Đang hiệu lực', variant: 'success' },
  expiring_soon: { label: 'Sắp hết hạn', variant: 'warning' },
  expired: { label: 'Đã hết hạn', variant: 'danger' },
};

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

export function RepositoryTable({
  items,
  loading,
  onViewMatrix,
  onViewHistory,
}: RepositoryTableProps) {
  if (loading) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>⏳</div>
          <p>Đang tải danh sách kho bảng giá...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📂</div>
          <p>Không tìm thấy bảng giá nào khớp với điều kiện tìm kiếm.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Khách sạn & Khu vực</th>
            <th>Mùa & Thời hạn</th>
            <th>Hợp đồng & Trạng thái</th>
            <th>Khung giá phòng</th>
            <th>Phê duyệt & Phiên bản</th>
            <th style={{ textAlign: 'right' }}>Thao tác tra cứu</th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const statusInfo = STATUS_CONFIG[item.contractStatus] ?? {
              label: item.contractStatus,
              variant: 'default',
            };

            const starLabel =
              item.star === 5
                ? item.fiveStarClass === 'international'
                  ? '5★ QT'
                  : '5★ Local'
                : `${item.star}★`;

            return (
              <tr key={item.id}>
                <td>
                  <div className={styles.hotelCell}>
                    <span className={styles.hotelName}>{item.hotelName}</span>
                    <div className={styles.hotelMeta}>
                      <span className={styles.sheetCode}>{item.sheetCode}</span>
                      <span>•</span>
                      <Badge variant="info">{starLabel}</Badge>
                      <span>•</span>
                      <span>{item.area}</span>
                    </div>
                  </div>
                </td>

                <td>
                  <div className={styles.seasonCell}>
                    <span className={styles.seasonName}>{item.seasonName}</span>
                    <span className={styles.seasonPeriod}>
                      {item.validFrom} → {item.validTo}
                    </span>
                  </div>
                </td>

                <td>
                  <div className={styles.contractCell}>
                    <span className={styles.contractNumber}>{item.contractNumber}</span>
                    <div>
                      <Badge variant={statusInfo.variant}>{statusInfo.label}</Badge>
                    </div>
                  </div>
                </td>

                <td>
                  <div className={styles.priceRangeCell}>
                    <span className={styles.priceRangeValue}>
                      {formatCurrency(item.priceRange.min)}
                    </span>
                    <span className={styles.priceSub}>
                      đến {formatCurrency(item.priceRange.max)}
                    </span>
                  </div>
                </td>

                <td>
                  <div className={styles.approvalCell}>
                    <span className={styles.approverName}>
                      {item.approvedBy.name} ({item.version})
                    </span>
                    <span className={styles.approvalTime}>{item.approvedAt}</span>
                  </div>
                </td>

                <td>
                  <div className={styles.actionsCell}>
                    <button
                      type="button"
                      className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
                      title="Xem chi tiết ma trận giá đa chiều (Read-only)"
                      onClick={() => onViewMatrix(item)}
                    >
                      👁 Xem ma trận
                    </button>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Xem biến động giá qua các năm"
                      onClick={() => onViewHistory(item.hotelId, item.hotelName)}
                    >
                      🕒 Lịch sử
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
