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
            <th>Phân khúc thị trường</th>
            <th>Vùng thị trường</th>
            <th>Quốc gia trực thuộc</th>
            <th>Biên độ Markup & Lead time</th>
            <th>Bảng giá liên kết</th>
            <th>Trạng thái</th>
            <th style={{ textAlign: 'right' }}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {items.map((seg) => {
            const regionInfo = REGION_CONFIG[seg.region] ?? {
              label: seg.region,
              variant: 'default',
            };

            const displayCountries = seg.countries.slice(0, 4);
            const remainingCount = seg.countries.length - 4;

            return (
              <tr key={seg.id}>
                <td>
                  <div className={styles.segmentCell}>
                    <div className={styles.segmentTitleRow}>
                      <span
                        className={styles.codeBadge}
                        style={{ backgroundColor: seg.badgeColor || '#3182ce' }}
                      >
                        {seg.code}
                      </span>
                      <span className={styles.segmentName}>{seg.name}</span>
                    </div>
                    <span className={styles.intlName}>{seg.internationalName}</span>
                  </div>
                </td>

                <td>
                  <Badge variant={regionInfo.variant}>{regionInfo.label}</Badge>
                </td>

                <td>
                  <div className={styles.countriesList}>
                    {displayCountries.map((c) => (
                      <span key={c.code} className={styles.countryTag}>
                        <span>{c.flagEmoji}</span>
                        <span>{c.name}</span>
                      </span>
                    ))}
                    {remainingCount > 0 && (
                      <button
                        type="button"
                        className={styles.moreCount}
                        onClick={() => onManageCountries(seg)}
                        title="Xem toàn bộ danh sách quốc gia"
                      >
                        +{remainingCount} quốc gia
                      </button>
                    )}
                  </div>
                </td>

                <td>
                  <div className={styles.markupCell}>
                    <span className={styles.markupValue}>
                      {seg.suggestedMarkupMin}% — {seg.suggestedMarkupMax}%
                    </span>
                    <span className={styles.leadTimeSub}>
                      Lead time: ~{seg.bookingWindowDaysAvg} ngày
                    </span>
                  </div>
                </td>

                <td>
                  {seg.activePriceSheetsCount > 0 ? (
                    <button
                      type="button"
                      className={styles.usageLink}
                      onClick={() => onViewUsage(seg)}
                      title="Xem danh sách bảng giá & dịch vụ đang liên kết"
                    >
                      {seg.activePriceSheetsCount} bảng giá
                    </button>
                  ) : (
                    <span style={{ color: '#a0aec0', fontSize: '12px' }}>Chưa có</span>
                  )}
                </td>

                <td>
                  <Badge variant={seg.isActive ? 'success' : 'default'}>
                    {seg.isActive ? 'Đang áp dụng' : 'Tạm dừng'}
                  </Badge>
                </td>

                <td>
                  <div className={styles.actionsCell}>
                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Chỉnh sửa thông tin phân khúc"
                      onClick={() => onEdit(seg)}
                    >
                      ✏️ Sửa
                    </button>

                    <button
                      type="button"
                      className={styles.actionBtn}
                      title="Quản lý và gán quốc gia"
                      onClick={() => onManageCountries(seg)}
                    >
                      🌍 Quốc gia
                    </button>

                    <button
                      type="button"
                      className={styles.actionBtn}
                      title={seg.isActive ? 'Tạm ngưng phân khúc' : 'Kích hoạt lại phân khúc'}
                      onClick={() => onToggleStatus(seg.id)}
                    >
                      {seg.isActive ? '⏸ Tạm dừng' : '▶ Kích hoạt'}
                    </button>

                    <button
                      type="button"
                      className={`${styles.actionBtn} ${styles.actionBtnDanger}`}
                      title="Xóa phân khúc (chỉ khi không có bảng giá liên kết)"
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
