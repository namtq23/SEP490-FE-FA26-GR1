import { Badge } from '@/components';
import type { PriceVarianceRow } from '../../services/report.types';
import styles from './PriceVarianceReport.module.css';

interface PriceVarianceReportProps {
  rows: PriceVarianceRow[];
}

export function PriceVarianceReport({ rows }: PriceVarianceReportProps) {
  const formatVnd = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
  };

  const renderStatus = (status: PriceVarianceRow['status']) => {
    switch (status) {
      case 'approved':
        return <Badge variant="success">Đã duyệt</Badge>;
      case 'pending':
        return <Badge variant="warning">Chờ duyệt</Badge>;
      case 'draft':
        return <Badge variant="default">Bản nháp</Badge>;
    }
  };

  if (rows.length === 0) {
    return (
      <div className={styles.tableWrap}>
        <div className={styles.emptyMsg}>
          Không có dữ liệu phù hợp với điều kiện tìm kiếm và bộ lọc.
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
              <th>Khách sạn & Khu vực</th>
              <th>Hạng phòng</th>
              <th>Mùa áp dụng</th>
              <th className={styles.priceCol}>Giá quy tắc chung</th>
              <th className={styles.priceCol}>Offer Âu - Mỹ</th>
              <th className={styles.priceCol}>Offer Đông Bắc Á</th>
              <th className={styles.priceCol}>Offer Nội địa</th>
              <th style={{ textAlign: 'center' }}>Chiết khấu TB</th>
              <th>Ngoại lệ</th>
              <th>Trạng thái</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>
                  <div className={styles.hotelCell}>
                    <span className={styles.hotelName}>{row.hotelName}</span>
                    <span className={styles.hotelSub}>
                      {row.star}★ • {row.area}
                    </span>
                  </div>
                </td>
                <td>{row.roomType}</td>
                <td>
                  <Badge variant={row.seasonType === 'peak' ? 'warning' : 'default'}>
                    {row.seasonName}
                  </Badge>
                  {row.validFrom && row.validTo && (
                    <div className={styles.validityDate}>
                      📅 {row.validFrom} → {row.validTo}
                    </div>
                  )}
                </td>
                <td className={`${styles.priceCol} ${styles.commonPrice}`}>
                  {formatVnd(row.commonPrice)}
                </td>
                <td className={`${styles.priceCol} ${styles.offerPrice}`}>
                  {formatVnd(row.offerPriceWestern)}
                </td>
                <td className={`${styles.priceCol} ${styles.offerPrice}`}>
                  {formatVnd(row.offerPriceEastAsia)}
                </td>
                <td className={`${styles.priceCol} ${styles.offerPrice}`}>
                  {formatVnd(row.offerPriceDomestic)}
                </td>
                <td style={{ textAlign: 'center' }}>
                  <span className={styles.discountBadge}>
                    -{row.discountPercentVsPublished}%
                  </span>
                </td>
                <td>
                  {row.hasExceptionApplied ? (
                    <span className={styles.exceptionTag}>⚠️ Có ngoại lệ</span>
                  ) : (
                    <span style={{ color: 'var(--color-muted)' }}>—</span>
                  )}
                </td>
                <td>{renderStatus(row.status)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
