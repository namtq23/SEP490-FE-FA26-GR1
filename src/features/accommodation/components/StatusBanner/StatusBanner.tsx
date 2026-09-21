import type { PriceSheet } from '../../services/price.types';
import { Badge } from '@/components/Badge';
import styles from './StatusBanner.module.css';

interface StatusBannerProps {
  sheet?: PriceSheet;
  onFixIssues?: () => void;
}

export function StatusBanner({ sheet }: StatusBannerProps) {
  if (!sheet) return null;

  const { status, returnedReason, returnedBy, returnedAt, submittedAt, approvedAt, updatedAt } =
    sheet;

  // Tính các trạng thái của timeline step
  const isDraft = status === 'draft';
  const isPending = status === 'pending';
  const isApproved = status === 'approved';
  const isReturned = status === 'returned';

  return (
    <div className={styles.bannerContainer}>
      {/* Thanh tiến trình quy trình phê duyệt */}
      <div className={styles.timeline}>
        <div
          className={`${styles.step} ${isDraft || isPending || isApproved ? styles.stepActive : ''}`}
        >
          <span className={styles.stepDot}>1</span>
          <span>Nháp dữ liệu</span>
        </div>

        <div
          className={`${styles.stepLine} ${isPending || isApproved || isReturned ? styles.stepLineFilled : ''}`}
        />

        <div
          className={`${styles.step} ${
            isPending
              ? styles.stepActive
              : isReturned
                ? styles.stepReturned
                : isApproved
                  ? styles.stepActive
                  : ''
          }`}
        >
          <span className={styles.stepDot}>2</span>
          <span>{isReturned ? 'Bị trả về' : 'Chờ kiểm duyệt'}</span>
        </div>

        <div
          className={`${styles.stepLine} ${isApproved ? styles.stepLineFilled : ''}`}
        />

        <div
          className={`${styles.step} ${isApproved ? styles.stepApproved : ''}`}
        >
          <span className={styles.stepDot}>3</span>
          <span>Đã phê duyệt (Có hiệu lực)</span>
        </div>
      </div>

      {/* Chi tiết theo trạng thái thực tế */}
      {isReturned && (
        <div className={`${styles.card} ${styles.cardReturned}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleArea}>
              <span className={styles.cardTitle}>
                ⚠️ Bảng giá bị Quản lý yêu cầu chỉnh sửa / Trả về
              </span>
              <Badge variant="danger">Cần bổ sung thông tin</Badge>
            </div>
            <div className={styles.metaRow} style={{ marginTop: 0 }}>
              {returnedBy && (
                <div className={styles.metaItem}>
                  <strong>Người trả về:</strong> {returnedBy}
                </div>
              )}
              {returnedAt && (
                <div className={styles.metaItem}>
                  <strong>Thời gian:</strong> {returnedAt}
                </div>
              )}
            </div>
          </div>

          <div className={styles.reasonBox}>
            <div className={styles.reasonLabel}>Lý do trả về từ Quản lý lưu trú:</div>
            <div className={styles.reasonContent}>{returnedReason}</div>
          </div>

          <div className={styles.fixHint}>
            💡 <strong>Hướng dẫn:</strong> Bạn có thể mở trực tiếp các ô giá được nêu
            trong lý do trên ma trận bên dưới hoặc mở khung <strong>Tài liệu hợp đồng PDF</strong> bên phải
            để đối chiếu. Sau khi sửa xong, nhấn nút <strong>Lưu nháp</strong> và{' '}
            <strong>Gửi phê duyệt</strong> lại.
          </div>
        </div>
      )}

      {isPending && (
        <div className={`${styles.card} ${styles.cardPending}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleArea}>
              <span className={styles.cardTitle}>⏳ Đang chờ Quản lý Lưu trú duyệt</span>
              <Badge variant="warning">Chờ duyệt</Badge>
            </div>
            <div className={styles.metaRow} style={{ marginTop: 0 }}>
              {submittedAt && (
                <div className={styles.metaItem}>
                  <strong>Gửi lúc:</strong> {submittedAt}
                </div>
              )}
              <div className={styles.metaItem}>
                <strong>Cập nhật:</strong> {updatedAt}
              </div>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-soft)' }}>
            Bảng giá đã được chuyển đến danh sách kiểm tra của Manager. Bạn vẫn có thể cập nhật
            giá hoặc lưu nháp chỉnh sửa trước khi cấp quản lý hoàn tất xem xét.
          </p>
        </div>
      )}

      {isApproved && (
        <div className={`${styles.card} ${styles.cardApproved}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleArea}>
              <span className={styles.cardTitle}>✅ Bảng giá đã được duyệt chính thức</span>
              <Badge variant="success">Có hiệu lực</Badge>
            </div>
            <div className={styles.metaRow} style={{ marginTop: 0 }}>
              {approvedAt && (
                <div className={styles.metaItem}>
                  <strong>Phê duyệt lúc:</strong> {approvedAt}
                </div>
              )}
              <div className={styles.metaItem}>
                <strong>Hiệu lực:</strong> Năm {sheet.year}
              </div>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-soft)' }}>
            Dữ liệu giá phòng này hiện đang được áp dụng tự động cho các Sale/Operator khi tính
            toán báo giá tour.
          </p>
        </div>
      )}

      {isDraft && (
        <div className={`${styles.card} ${styles.cardDraft}`}>
          <div className={styles.cardHeader}>
            <div className={styles.cardTitleArea}>
              <span className={styles.cardTitle}>📝 Đang soạn thảo bảng giá (Bản nháp)</span>
              <Badge variant="default">Bản nháp</Badge>
            </div>
            <div className={styles.metaRow} style={{ marginTop: 0 }}>
              <div className={styles.metaItem}>
                <strong>Lần sửa gần nhất:</strong> {updatedAt}
              </div>
            </div>
          </div>
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink-soft)' }}>
            Vui lòng điền đầy đủ giá chung, giá offer cho các phân khúc thị trường và đính kèm
            hợp đồng PDF gốc trước khi gửi duyệt.
          </p>
        </div>
      )}
    </div>
  );
}
