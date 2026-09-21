import { Badge } from '@/components';
import type {
  RoomType,
  MarketSegment,
  PriceCell,
} from '../../services/approval.types';
import styles from './PriceMatrixView.module.css';

interface Props {
  roomTypes: RoomType[];
  segments: MarketSegment[];
  cells: PriceCell[];
  seasonName: string;
}

export function PriceMatrixView({
  roomTypes,
  segments,
  cells,
  seasonName,
}: Props) {
  const getCell = (roomTypeId: string, segmentId: string): PriceCell | undefined => {
    return cells.find(
      (c) => c.roomTypeId === roomTypeId && c.segmentId === segmentId
    );
  };

  const formatVnd = (amount?: number) => {
    if (typeof amount !== 'number') return '—';
    return `${amount.toLocaleString('vi-VN')} đ`;
  };

  const conflictCount = cells.filter((c) => c.hasConflict).length;
  const offerCount = cells.filter((c) => !!c.offerPrice).length;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <div className={styles.titleWrapper}>
          <h2 className={styles.title}>Bảng giá đa chiều theo phân khúc</h2>
          <Badge variant="primary">{seasonName}</Badge>
        </div>
        <div className={styles.metaTags}>
          <Badge variant="info">Tổng: {cells.length} ô giá</Badge>
          <Badge variant="success">Ưu đãi: {offerCount} giá offer</Badge>
          {conflictCount > 0 && (
            <Badge variant="danger">⚠️ {conflictCount} ô cần lưu ý</Badge>
          )}
        </div>
      </header>

      <div className={styles.tableWrapper}>
        <table className={styles.matrixTable}>
          <thead>
            <tr>
              <th className={styles.thRoom}>Hạng phòng / Công suất</th>
              {segments.map((seg) => (
                <th key={seg.id} className={styles.thSegment}>
                  <span className={styles.segmentName}>{seg.name}</span>
                  <span className={styles.segmentCountries}>
                    ({seg.countries.slice(0, 3).join(', ')}
                    {seg.countries.length > 3 ? '...' : ''})
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {roomTypes.map((room) => (
              <tr key={room.id}>
                <td className={styles.roomCell}>
                  <div className={styles.roomName}>
                    <span>🛏</span>
                    <span>{room.name}</span>
                  </div>
                  <span className={styles.roomCapacity}>
                    Tiêu chuẩn: {room.capacity} khách
                  </span>
                  {room.description && (
                    <div className={styles.roomDesc}>{room.description}</div>
                  )}
                </td>

                {segments.map((seg) => {
                  const cell = getCell(room.id, seg.id);
                  if (!cell) {
                    return (
                      <td key={seg.id} className={styles.priceCell}>
                        <span style={{ color: 'var(--color-muted)' }}>Chưa có giá</span>
                      </td>
                    );
                  }

                  return (
                    <td
                      key={seg.id}
                      className={`${styles.priceCell} ${
                        cell.hasConflict ? styles.priceCellConflict : ''
                      }`}
                    >
                      <div className={styles.priceBlock}>
                        <div className={styles.priceRow}>
                          <span className={styles.priceLabel}>Giá chuẩn:</span>
                          <span className={styles.commonPrice}>
                            {formatVnd(cell.commonPrice)}
                          </span>
                        </div>

                        {cell.offerPrice && (
                          <div className={styles.offerPriceRow}>
                            <span className={styles.priceLabel} style={{ color: 'var(--color-primary)' }}>
                              Giá Offer:
                            </span>
                            <span className={styles.offerPrice}>
                              {formatVnd(cell.offerPrice)}
                            </span>
                          </div>
                        )}

                        {cell.surcharge && cell.surcharge > 0 ? (
                          <div className={styles.surcharge}>
                            <span>⚡ Phụ thu:</span>
                            <span>+{formatVnd(cell.surcharge)}</span>
                          </div>
                        ) : null}

                        {cell.note && (
                          <div className={styles.cellNote} title={cell.note}>
                            💬 {cell.note}
                          </div>
                        )}

                        {cell.hasConflict && (
                          <div className={styles.conflictBadge}>
                            <span>⚠️ Đối soát kỹ PDF gốc</span>
                          </div>
                        )}
                      </div>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <footer className={styles.legend}>
        <div className={styles.legendItem}>
          <span className={styles.dotCommon} />
          <span>Giá chuẩn (áp dụng toàn thị trường)</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.dotOffer} />
          <span>Giá Offer riêng (hợp đồng ưu đãi)</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.dotSurcharge} />
          <span>Phụ thu cuối tuần / lễ tết</span>
        </div>
        <div className={styles.legendItem}>
          <span className={styles.dotConflict} />
          <span>Cảnh báo chênh lệch cần kiểm tra</span>
        </div>
      </footer>
    </div>
  );
}
