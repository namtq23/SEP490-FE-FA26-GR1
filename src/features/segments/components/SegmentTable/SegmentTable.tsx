import type { NationalitySegment, MarketRegion } from '../../services/segment.types';
import { Badge } from '@/components';
import type { BadgeVariant } from '@/components';
import type { Id } from '@/types/common';
import styles from './SegmentTable.module.css';

interface SegmentTableProps {
  items: NationalitySegment[];
  loading?: boolean;
  onEdit: (segment: NationalitySegment) => void;
  onManageCountries: (segment: NationalitySegment) => void;
  onViewUsage: (segment: NationalitySegment) => void;
  onToggleStatus: (id: Id) => void;
  onDelete: (id: Id) => void;
}

const REGION_CONFIG: Record<MarketRegion, { label: string; variant: BadgeVariant }> = {
  inbound_longhaul: { label: 'Inbound chặng dài', variant: 'primary' },
  inbound_shorthaul: { label: 'Inbound chặng ngắn', variant: 'info' },
  domestic: { label: 'Nội địa', variant: 'success' },
  emerging: { label: 'Mới nổi / VIP', variant: 'warning' },
};

export function SegmentTable({
  items,
  loading,
  onEdit,
  onManageCountries,
  onViewUsage,
  onToggleStatus,
  onDelete,
}: SegmentTableProps) {
  if (loading) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>⏳</div>
          <p>Đang tải danh sách phân khúc thị trường...</p>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className={styles.tableWrapper}>
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📂</div>
          <p>Không tìm thấy phân khúc nào khớp với điều kiện tìm kiếm.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.tableWrapper}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Phân khúc</th>
            <th className={styles.colCenter}>Loại</th>
            <th>Quốc gia</th>
            <th className={styles.colCenter}>Bảng giá</th>
            <th className={styles.colCenter}>Trạng thái</th>
            <th className={styles.colCenter}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.map((seg) => {
            const regionInfo = REGION_CONFIG[seg.region] ?? {
              label: seg.region,
              variant: 'default',
            };

            const previewNames = seg.countries
              .slice(0, 3)
              .map((c) => c.name)
              .join(', ');
            const hasMore = seg.countries.length > 3;

            return (
              <tr key={seg.id}>
                <td>
                  <div className={styles.segmentCell}>
                    <span className={styles.segmentName}>{seg.name}</span>
                    <span className={styles.intlName}>{seg.internationalName}</span>
                  </div>
                </td>

                <td className={styles.colCenter}>
                  <Badge variant={regionInfo.variant}>{regionInfo.label}</Badge>
                </td>

                <td>
                  {seg.countries.length > 0 ? (
                    <button
                      type="button"
                      className={styles.countriesSummary}
                      onClick={() => onManageCountries(seg)}
                      title={seg.countries.map((c) => c.name).join(', ')}
                    >
                      <span className={styles.countriesCount}>
                        {seg.countries.length} quốc gia
                      </span>
                      <span className={styles.countriesPreview}>
                        {previewNames}
                        {hasMore && '…'}
                      </span>
                    </button>
                  ) : (
                    <span className={styles.muted}>Chưa gán</span>
                  )}
                </td>

                <td className={styles.colCenter}>
                  {seg.activePriceSheetsCount > 0 ? (
                    <button
                      type="button"
                      className={styles.usageLink}
                      onClick={() => onViewUsage(seg)}
                      title="Xem danh sách bảng giá & dịch vụ đang liên kết"
                    >
                      {seg.activePriceSheetsCount}
                    </button>
                  ) : (
                    <span className={styles.muted}>—</span>
                  )}
                </td>

                <td className={styles.colCenter}>
                  <Badge variant={seg.isActive ? 'success' : 'default'}>
                    {seg.isActive ? 'Đang áp dụng' : 'Tạm dừng'}
                  </Badge>
                </td>

                <td className={styles.colCenter}>
                  <div className={styles.actionsCell}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Chỉnh sửa thông tin phân khúc"
                      aria-label="Sửa phân khúc"
                      onClick={() => onEdit(seg)}
                    >
                      ✏️
                    </button>

                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Quản lý và gán quốc gia"
                      aria-label="Quản lý quốc gia"
                      onClick={() => onManageCountries(seg)}
                    >
                      🌍
                    </button>

                    <button
                      type="button"
                      className={styles.actionBtn}
                      title={seg.isActive ? 'Tạm ngưng phân khúc' : 'Kích hoạt lại phân khúc'}
                      aria-label={seg.isActive ? 'Tạm ngưng phân khúc' : 'Kích hoạt phân khúc'}
                      onClick={() => onToggleStatus(seg.id)}
                    >
                      {seg.isActive ? '⏸' : '▶'}
                    </button>

                    <button
                      type="button"
                      className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                      title="Xóa phân khúc (chỉ khi không có bảng giá liên kết)"
                      aria-label="Xóa phân khúc"
                      onClick={() => {
                        if (
                          window.confirm(
                            `Bạn có chắc chắn muốn xóa phân khúc "${seg.name}"? Thao tác này không thể hoàn tác.`
                          )
                        ) {
                          onDelete(seg.id);
                        }
                      }}
                    >
                      🗑️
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
