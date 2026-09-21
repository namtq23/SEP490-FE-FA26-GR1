import type { Season, SeasonHotelCoverage } from '../../services/season.types';
import { Modal, Badge, Spinner, Button } from '@/components';
import styles from './SeasonDetailModal.module.css';

interface SeasonDetailModalProps {
  isOpen: boolean;
  season: Season | null;
  coverage: SeasonHotelCoverage | null;
  loading?: boolean;
  onClose: () => void;
}

function formatDate(dStr: string): string {
  if (!dStr) return '';
  const parts = dStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return dStr;
}

export function SeasonDetailModal({
  isOpen,
  season,
  coverage,
  loading = false,
  onClose,
}: SeasonDetailModalProps) {
  if (!isOpen || !season) return null;

  const totalHotels = coverage?.totalHotels ?? season.totalHotelsCount;
  const completedHotels = coverage?.totalCompleted ?? season.hotelCoverageCount;
  const coveragePercent =
    totalHotels > 0 ? Math.round((completedHotels / totalHotels) * 100) : 0;

  return (
    <Modal
      title={`Chi tiết Mùa & Độ phủ Giá: ${season.name}`}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.container}>
        {/* Overview Box */}
        <div className={styles.overviewBox}>
          <div className={styles.overviewTop}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={styles.codePill}>{season.code}</span>
              <Badge variant={season.type === 'peak' ? 'warning' : season.type === 'holiday' ? 'danger' : 'info'}>
                {season.type === 'peak' ? 'Cao điểm' : season.type === 'holiday' ? 'Lễ Tết' : 'Thấp điểm'}
              </Badge>
              <Badge variant={season.status === 'active' ? 'success' : 'default'}>
                {season.status === 'active' ? 'Đang áp dụng' : 'Chưa kích hoạt'}
              </Badge>
            </div>
            <span style={{ fontSize: 13, color: 'var(--color-muted)' }}>
              Năm chiến dịch: <strong>{season.year}</strong>
            </span>
          </div>

          <div className={styles.metaGrid}>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Thời gian hiệu lực:</span>
              <span className={styles.metaValue}>
                {formatDate(season.fromDate)} ➔ {formatDate(season.toDate)}
              </span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Độ ưu tiên áp dụng:</span>
              <span className={styles.metaValue}>{season.priority} / 10</span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Phụ thu khuyến nghị:</span>
              <span className={styles.metaValue}>
                {season.defaultSurchargePercent > 0 ? `+${season.defaultSurchargePercent}%` : `${season.defaultSurchargePercent}%`}
              </span>
            </div>
            <div className={styles.metaItem}>
              <span className={styles.metaLabel}>Quy tắc giá liên kết:</span>
              <span className={styles.metaValue}>{season.linkedRulesCount} quy tắc</span>
            </div>
          </div>

          {season.description && (
            <div style={{ fontSize: 13, color: 'var(--color-ink-soft)', fontStyle: 'italic', borderTop: '1px dashed var(--color-line)', paddingTop: 8 }}>
              "{season.description}"
            </div>
          )}

          {/* Progress bar toan he thong */}
          <div className={styles.totalCoverageRow}>
            <div className={styles.coverageHeader}>
              <span className={styles.coverageTitle}>
                Độ phủ giá khách sạn toàn hệ thống: {completedHotels}/{totalHotels} Khách sạn
              </span>
              <span className={styles.coverageScore}>{coveragePercent}%</span>
            </div>
            <div className={styles.progressTrack}>
              <div
                className={styles.progressBar}
                style={{ width: `${Math.min(100, coveragePercent)}%` }}
              />
            </div>
          </div>
        </div>

        {/* Breakdown by destination area */}
        <div>
          <h3 className={styles.sectionTitle}>
            <span>📍</span> Tiến độ thu thập Bảng giá theo Địa bàn Trọng điểm
          </h3>

          {loading ? (
            <div className={styles.loadingBox}>
              <Spinner size="md" />
              <span>Đang tính toán dữ liệu độ phủ theo địa bàn...</span>
            </div>
          ) : coverage && coverage.areaBreakdown.length > 0 ? (
            <div className={styles.areaList}>
              {coverage.areaBreakdown.map((area) => (
                <div key={area.areaId} className={styles.areaCard}>
                  <div className={styles.areaHeader}>
                    <span className={styles.areaName}>{area.areaName}</span>
                    <span className={styles.areaStats}>
                      {area.completedHotels}/{area.totalHotels} KS ({area.coveragePercent}%)
                    </span>
                  </div>

                  <div className={styles.progressTrack}>
                    <div
                      className={styles.progressBar}
                      style={{ width: `${Math.min(100, area.coveragePercent)}%` }}
                    />
                  </div>

                  {area.hotels && area.hotels.length > 0 && (
                    <div className={styles.hotelList}>
                      {area.hotels.map((h) => (
                        <div key={String(h.id)} className={styles.hotelRow}>
                          <span className={styles.hotelName}>
                            {'★'.repeat(h.star)} {h.name}
                          </span>
                          <Badge
                            variant={
                              h.priceSheetStatus === 'approved'
                                ? 'success'
                                : h.priceSheetStatus === 'pending'
                                ? 'warning'
                                : 'default'
                            }
                          >
                            {h.priceSheetStatus === 'approved'
                              ? '✓ Đã duyệt giá'
                              : h.priceSheetStatus === 'pending'
                              ? '⏳ Chờ duyệt'
                              : '✕ Chưa có giá'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p style={{ fontSize: 13, color: 'var(--color-muted)' }}>
              Chưa có dữ liệu phân rã chi tiết cho mùa này.
            </p>
          )}
        </div>
      </div>

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
