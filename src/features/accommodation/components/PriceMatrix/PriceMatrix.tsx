import type { Id } from '@/types/common';
import type { Hotel, MarketSegment, PriceSheet, PriceCell } from '../../services/price.types';
import styles from './PriceMatrix.module.css';

interface PriceMatrixProps {
  hotel?: Hotel;
  segments: MarketSegment[];
  sheet?: PriceSheet;
  onCellClick: (roomTypeId: Id, segmentId: Id) => void;
}

export function PriceMatrix({ hotel, segments, sheet, onCellClick }: PriceMatrixProps) {
  if (!hotel) {
    return <div style={{ padding: 'var(--space-4)' }}>Vui lòng chọn khách sạn</div>;
  }

  // Helper định dạng tiền VND
  const formatMoney = (amount?: number) => {
    if (amount === undefined || isNaN(amount)) return '-';
    return new Intl.NumberFormat('vi-VN').format(amount) + ' ₫';
  };

  // Tính phần trăm chiết khấu giữa Giá Offer và Giá Quy tắc chung
  const calculateDiscountPercent = (common: number, offer?: number) => {
    if (!offer || offer >= common) return null;
    const pct = Math.round(((common - offer) / common) * 100);
    return `-${pct}%`;
  };

  return (
    <div className={styles.matrixContainer}>
      <div className={styles.matrixToolbar}>
        <div className={styles.matrixTitle}>
          <span>📊 Ma trận giá phòng đa chiều</span>
          <span style={{ fontWeight: 400, color: 'var(--color-ink-soft)' }}>
            ({hotel.roomTypes.length} hạng phòng × {segments.length} phân khúc quốc tịch)
          </span>
        </div>
        <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)' }}>
          💡 <em>Nhấp chuột vào từng ô giá để sửa giá chung, giá offer hoặc thêm phụ thu</em>
        </div>
      </div>

      <div className={styles.tableWrapper}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th className={styles.thCorner}>
                Hạng phòng \ Phân khúc
              </th>
              {segments.map((seg) => (
                <th key={seg.id} className={styles.thSegment}>
                  <div className={styles.segmentHeader}>
                    <span className={styles.segmentCode} style={{ color: 'var(--color-primary)' }}>
                      {seg.code}
                    </span>
                    <span className={styles.segmentName}>{seg.name}</span>
                    <span className={styles.segmentDesc}>{seg.description}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {hotel.roomTypes.map((room) => (
              <tr key={room.id} className={styles.trRoom}>
                {/* Tiêu đề dòng: Thông tin Hạng phòng */}
                <td className={styles.tdRoom}>
                  <div className={styles.roomName}>{room.name}</div>
                  <div className={styles.roomMeta}>
                    <span>👥 Sức chứa: {room.capacity} người lớn</span>
                    <span>🛏️ Giường: {room.bedType}</span>
                    {room.baseAreaM2 && <span>📐 Diện tích: {room.baseAreaM2} m²</span>}
                  </div>
                </td>

                {/* Các ô giá giao giữa Hạng phòng và Phân khúc quốc tịch */}
                {segments.map((seg) => {
                  const cell: PriceCell | undefined = sheet?.cells.find(
                    (c) => c.roomTypeId === room.id && c.segmentId === seg.id
                  );

                  return (
                    <td key={seg.id} className={styles.tdCell}>
                      {cell ? (
                        <div
                          className={styles.priceCard}
                          onClick={() => onCellClick(room.id, seg.id)}
                          role="button"
                          tabIndex={0}
                          title="Nhấp để chỉnh sửa ô giá này"
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              onCellClick(room.id, seg.id);
                            }
                          }}
                        >
                          {/* Giá Offer và Giảm % */}
                          {cell.offerPrice ? (
                            <>
                              <div className={styles.priceRow}>
                                <span className={styles.priceLabel}>Giá Offer:</span>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                  <span className={styles.offerPriceVal}>
                                    {formatMoney(cell.offerPrice)}
                                  </span>
                                  {calculateDiscountPercent(cell.commonPrice, cell.offerPrice) && (
                                    <span className={styles.discountBadge}>
                                      {calculateDiscountPercent(cell.commonPrice, cell.offerPrice)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              <div className={styles.priceRow}>
                                <span className={styles.priceLabel}>Giá chung:</span>
                                <span className={styles.commonPriceVal}>
                                  {formatMoney(cell.commonPrice)}
                                </span>
                              </div>
                            </>
                          ) : (
                            <div className={styles.priceRow}>
                              <span className={styles.priceLabel}>Giá niêm yết:</span>
                              <span className={styles.commonPriceValOnly}>
                                {formatMoney(cell.commonPrice)}
                              </span>
                            </div>
                          )}

                          {/* Phụ thu cuối tuần / giường phụ */}
                          {cell.surcharge !== undefined && cell.surcharge > 0 && (
                            <div className={styles.surchargeRow}>
                              <span>Phụ thu:</span>
                              <strong>+{formatMoney(cell.surcharge)}</strong>
                            </div>
                          )}

                          {/* Ghi chú điều kiện nếu có */}
                          {cell.note && (
                            <div className={styles.noteBadge} title={cell.note}>
                              📝 {cell.note}
                            </div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          className={styles.emptyCell}
                          onClick={() => onCellClick(room.id, seg.id)}
                        >
                          + Nhập giá
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className={styles.matrixFooter}>
        <div className={styles.legendList}>
          <div className={styles.legendItem}>
            <span className={styles.dotOffer} />
            <span><strong>Giá Offer:</strong> Giá ưu đãi theo Hợp đồng lưu trú ký riêng</span>
          </div>
          <div className={styles.legendItem}>
            <span className={styles.dotCommon} />
            <span><strong>Giá chung:</strong> Khung giá quy tắc chuẩn của khách sạn</span>
          </div>
          <div className={styles.legendItem}>
            <span className={styles.dotSurcharge} />
            <span><strong>Phụ thu:</strong> Phụ thu cuối tuần / mùa lễ / thêm giường</span>
          </div>
        </div>

        <div>
          Đơn vị tính: <strong>VNĐ / phòng / đêm</strong> (Đã bao gồm VAT & Phí dịch vụ)
        </div>
      </div>
    </div>
  );
}
