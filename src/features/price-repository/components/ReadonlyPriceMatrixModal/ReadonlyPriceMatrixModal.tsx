import type { PriceRepositoryItem } from '../../services/priceRepository.types';
import { Modal, Button, Badge } from '@/components';
import styles from './ReadonlyPriceMatrixModal.module.css';

interface ReadonlyPriceMatrixModalProps {
  item: PriceRepositoryItem | null;
  onClose: () => void;
}

function formatCurrency(amount: number): string {
  return `${amount.toLocaleString('vi-VN')} đ`;
}

export function ReadonlyPriceMatrixModal({ item, onClose }: ReadonlyPriceMatrixModalProps) {
  if (!item) return null;

  return (
    <Modal
      title={`Ma trận giá đa chiều: ${item.hotelName}`}
      onClose={onClose}
      size="xl"
    >
      {/* Header Info */}
      <div className={styles.headerMeta}>
        <div className={styles.metaCol}>
          <span className={styles.metaLabel}>Mã bảng giá</span>
          <span className={styles.metaValue}>{item.sheetCode}</span>
        </div>
        <div className={styles.metaCol}>
          <span className={styles.metaLabel}>Hạng sao / Địa phương</span>
          <span className={styles.metaValue}>
            {item.star}★ ({item.area})
          </span>
        </div>
        <div className={styles.metaCol}>
          <span className={styles.metaLabel}>Mùa áp dụng</span>
          <span className={styles.metaValue}>{item.seasonName}</span>
        </div>
        <div className={styles.metaCol}>
          <span className={styles.metaLabel}>Số Hợp đồng</span>
          <span className={styles.metaValue}>{item.contractNumber}</span>
        </div>
        <div className={styles.metaCol}>
          <span className={styles.metaLabel}>Phiên bản</span>
          <span className={styles.metaValue}>
            <Badge variant="primary">{item.version}</Badge>
          </span>
        </div>
      </div>

      <div className={styles.readOnlyBanner}>
        <span>🔒</span>
        <span>
          <strong>Chế độ xem Tổng quan (Read-Only):</strong> Bảng giá đã được cấp Quản lý phê duyệt và khoá số liệu. Mọi thay đổi phải thông qua quy trình đề xuất cập nhật hợp đồng mới.
        </span>
      </div>

      {/* Multi-dimensional Price Matrix Table */}
      <div className={styles.matrixContainer}>
        <table className={styles.matrixTable}>
          <thead>
            <tr>
              <th className={styles.roomCol}>Hạng phòng \ Phân khúc thị trường</th>
              {item.segments.map((seg) => (
                <th key={seg.id} className={styles.segmentHeader}>
                  <span>{seg.name}</span>
                  <span className={styles.segmentSub}>
                    ({seg.countries.join(', ')})
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {item.roomTypes.map((room) => (
              <tr key={room.id}>
                <td className={styles.roomCol}>
                  <div className={styles.roomName}>{room.name}</div>
                  <div className={styles.roomCap}>Tiêu chuẩn: {room.capacity} khách</div>
                </td>
                {item.segments.map((seg) => {
                  const cell = item.cells.find(
                    (c) => c.roomTypeId === room.id && c.segmentId === seg.id
                  );

                  if (!cell) {
                    return (
                      <td key={seg.id} className={styles.emptyCell}>
                        Chưa định giá
                      </td>
                    );
                  }

                  return (
                    <td key={seg.id}>
                      <div className={styles.cellBox}>
                        {cell.offerPrice ? (
                          <>
                            <span className={styles.offerPrice}>
                              {formatCurrency(cell.offerPrice)}
                            </span>
                            <span className={styles.commonPrice}>
                              Gốc: {formatCurrency(cell.commonPrice)}
                            </span>
                          </>
                        ) : (
                          <span className={styles.commonPriceNoOffer}>
                            {formatCurrency(cell.commonPrice)}
                          </span>
                        )}

                        {cell.surcharge ? (
                          <span className={styles.surchargeTag}>
                            + {formatCurrency(cell.surcharge)} (phụ thu)
                          </span>
                        ) : null}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Audit Info Footer */}
      <div className={styles.auditFooter}>
        <span>
          Người phê duyệt: <strong>{item.approvedBy.name}</strong> ({item.approvedBy.role}) — Thời điểm:{' '}
          {item.approvedAt}
        </span>
        <span>
          Tài liệu đính kèm: <strong>{item.sourcePdfName ?? 'Bản scan hợp đồng ký kết'}</strong>
        </span>
      </div>

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>
          Đóng cửa sổ
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
