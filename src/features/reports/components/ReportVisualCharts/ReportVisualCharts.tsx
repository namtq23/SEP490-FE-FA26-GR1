import { useState, useMemo } from 'react';
import type { PriceVarianceRow, ExceptionAuditItem } from '../../services/report.types';
import styles from './ReportVisualCharts.module.css';

interface ReportVisualChartsProps {
  rows: PriceVarianceRow[];
  tab: 'variance' | 'exceptions' | 'coverage';
  exceptions?: ExceptionAuditItem[];
}

export function ReportVisualCharts({ rows, tab, exceptions = [] }: ReportVisualChartsProps) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const formatVnd = (price: number) => {
    return new Intl.NumberFormat('vi-VN').format(price) + ' đ';
  };

  // Tính toán số liệu tổng hợp cho Tab Biến động giá
  const varianceMetrics = useMemo(() => {
    if (!rows.length) return null;

    const count = rows.length;
    const totalCommon = rows.reduce((sum, r) => sum + r.commonPrice, 0);
    const totalWestern = rows.reduce((sum, r) => sum + r.offerPriceWestern, 0);
    const totalEastAsia = rows.reduce((sum, r) => sum + r.offerPriceEastAsia, 0);
    const totalDomestic = rows.reduce((sum, r) => sum + r.offerPriceDomestic, 0);
    const totalDiscount = rows.reduce((sum, r) => sum + r.discountPercentVsPublished, 0);
    const exceptionCount = rows.filter((r) => r.hasExceptionApplied).length;

    const avgCommon = Math.round(totalCommon / count);
    const avgWestern = Math.round(totalWestern / count);
    const avgEastAsia = Math.round(totalEastAsia / count);
    const avgDomestic = Math.round(totalDomestic / count);
    const avgDiscount = (totalDiscount / count).toFixed(1);

    // Chênh lệch % so với Giá quy tắc chung
    const westernDiff = (((avgWestern - avgCommon) / (avgCommon || 1)) * 100).toFixed(1);
    const eastAsiaDiff = (((avgEastAsia - avgCommon) / (avgCommon || 1)) * 100).toFixed(1);
    const domesticDiff = (((avgDomestic - avgCommon) / (avgCommon || 1)) * 100).toFixed(1);

    // Chuẩn hóa chiều cao cột (max 130px)
    const maxVal = Math.max(avgCommon, avgWestern, avgEastAsia, avgDomestic, 1);
    const barHeight = (val: number) => Math.max(Math.round((val / maxVal) * 130), 24);

    // Gom nhóm theo khu vực
    const areaMap: Record<
      string,
      { count: number; totalDiscount: number; minPrice: number; maxPrice: number }
    > = {};

    rows.forEach((r) => {
      const area = r.area || 'Khác';
      if (!areaMap[area]) {
        areaMap[area] = {
          count: 0,
          totalDiscount: 0,
          minPrice: r.offerPriceDomestic,
          maxPrice: r.commonPrice,
        };
      }
      areaMap[area].count += 1;
      areaMap[area].totalDiscount += r.discountPercentVsPublished;
      areaMap[area].minPrice = Math.min(areaMap[area].minPrice, r.offerPriceDomestic);
      areaMap[area].maxPrice = Math.max(areaMap[area].maxPrice, r.commonPrice);
    });

    const areaList = Object.entries(areaMap)
      .map(([name, data]) => ({
        name,
        count: data.count,
        avgDiscount: parseFloat((data.totalDiscount / data.count).toFixed(1)),
        minPrice: data.minPrice,
        maxPrice: data.maxPrice,
      }))
      .sort((a, b) => b.avgDiscount - a.avgDiscount);

    const maxAreaDiscount = Math.max(...areaList.map((a) => a.avgDiscount), 35);

    return {
      count,
      avgCommon,
      avgWestern,
      avgEastAsia,
      avgDomestic,
      avgDiscount,
      exceptionCount,
      westernDiff,
      eastAsiaDiff,
      domesticDiff,
      barHeight,
      areaList,
      maxAreaDiscount,
    };
  }, [rows]);

  // Tính toán số liệu tổng hợp cho Tab Ngoại lệ
  const exceptionMetrics = useMemo(() => {
    if (!exceptions.length) return null;

    const count = exceptions.length;
    const highRisk = exceptions.filter((e) => e.impactScore === 'high').length;
    const medRisk = exceptions.filter((e) => e.impactScore === 'medium').length;
    const lowRisk = exceptions.filter((e) => e.impactScore === 'low').length;
    const avgDiscountRate = (
      exceptions.reduce((sum, e) => sum + e.discountRate, 0) / count
    ).toFixed(1);

    // Gom nhóm lý do
    const reasonsMap: Record<string, number> = {};
    exceptions.forEach((e) => {
      reasonsMap[e.reason] = (reasonsMap[e.reason] || 0) + 1;
    });

    const topReasons = Object.entries(reasonsMap)
      .map(([reason, qty]) => ({ reason, qty }))
      .sort((a, b) => b.qty - a.qty);

    return {
      count,
      highRisk,
      medRisk,
      lowRisk,
      avgDiscountRate,
      topReasons,
    };
  }, [exceptions]);

  if (tab === 'coverage') return null;
  if (tab === 'variance' && !varianceMetrics) return null;
  if (tab === 'exceptions' && !exceptionMetrics) return null;

  return (
    <div className={styles.container}>
      {/* Header bar */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <h2 className={styles.title}>
            <span>📊</span>
            {tab === 'variance'
              ? 'Phân tích Trực quan Biến động & Chênh lệch Giá'
              : 'Trực quan hoá Rủi ro & Tỷ lệ Ngoại lệ Giá'}
          </h2>
          <span className={styles.countTag}>
            {tab === 'variance'
              ? `${varianceMetrics?.count} cấu hình phòng trong kỳ`
              : `${exceptionMetrics?.count} hồ sơ ngoại lệ trong kỳ`}
          </span>
        </div>

        <button
          type="button"
          className={styles.toggleBtn}
          onClick={() => setIsCollapsed(!isCollapsed)}
          title={isCollapsed ? 'Mở rộng biểu đồ trực quan' : 'Thu gọn biểu đồ trực quan'}
        >
          {isCollapsed ? 'Mở rộng biểu đồ ▼' : 'Thu gọn biểu đồ ▲'}
        </button>
      </div>

      {/* Body content */}
      {!isCollapsed && (
        <div className={styles.content}>
          {tab === 'variance' && varianceMetrics && (
            <>
              {/* Metric Strip */}
              <div className={styles.metricStrip}>
                <div className={styles.metricCard}>
                  <div className={styles.metricLabel}>
                    <span>Giá quy tắc chung TB</span>
                    <span>🏢</span>
                  </div>
                  <div className={styles.metricValue}>{formatVnd(varianceMetrics.avgCommon)}</div>
                  <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
                    Mức giá niêm yết chuẩn
                  </span>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricLabel}>
                    <span>Offer Âu - Mỹ TB</span>
                    <span>🌍</span>
                  </div>
                  <div className={styles.metricValue}>{formatVnd(varianceMetrics.avgWestern)}</div>
                  <span className={`${styles.metricDiff} ${styles.metricDiffBlue}`}>
                    {varianceMetrics.westernDiff}% vs giá chung
                  </span>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricLabel}>
                    <span>Offer Đông Bắc Á TB</span>
                    <span>🗾</span>
                  </div>
                  <div className={styles.metricValue}>{formatVnd(varianceMetrics.avgEastAsia)}</div>
                  <span className={`${styles.metricDiff} ${styles.metricDiffPurple}`}>
                    {varianceMetrics.eastAsiaDiff}% vs giá chung
                  </span>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricLabel}>
                    <span>Offer Nội địa TB</span>
                    <span>🇻🇳</span>
                  </div>
                  <div className={styles.metricValue}>{formatVnd(varianceMetrics.avgDomestic)}</div>
                  <span className={`${styles.metricDiff} ${styles.metricDiffGreen}`}>
                    {varianceMetrics.domesticDiff}% vs giá chung
                  </span>
                </div>

                <div className={styles.metricCard}>
                  <div className={styles.metricLabel}>
                    <span>Chiết khấu TB</span>
                    <span>🏷️</span>
                  </div>
                  <div className={styles.metricValue}>{varianceMetrics.avgDiscount}%</div>
                  <span style={{ fontSize: '11px', color: 'var(--color-ink-soft)' }}>
                    {varianceMetrics.exceptionCount} phòng có ngoại lệ
                  </span>
                </div>
              </div>

              {/* Two charts row */}
              <div className={styles.chartsGrid}>
                {/* Chart 1: So sánh giá theo thị trường */}
                <div className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <h3 className={styles.chartTitle}>
                      <span>📈</span> So sánh Mức giá Bình quân theo Thị trường Khách
                    </h3>
                    <span className={styles.chartSub}>Đơn vị: VNĐ / phòng / đêm</span>
                  </div>

                  <div className={styles.barComparisonWrap}>
                    {/* Cột Quy tắc chung */}
                    <div className={styles.barCol}>
                      <span className={styles.barValueTop}>
                        {formatVnd(varianceMetrics.avgCommon)}
                      </span>
                      <div
                        className={styles.barTrack}
                        style={{ height: `${varianceMetrics.barHeight(varianceMetrics.avgCommon)}px` }}
                      >
                        <div
                          className={`${styles.barFill} ${styles.barFillBase}`}
                          style={{ height: '100%' }}
                        />
                      </div>
                      <span className={styles.barLabelBottom}>Quy tắc chung</span>
                      <span className={styles.barSubDiff}>Gốc 100%</span>
                    </div>

                    {/* Cột Âu - Mỹ */}
                    <div className={styles.barCol}>
                      <span className={styles.barValueTop}>
                        {formatVnd(varianceMetrics.avgWestern)}
                      </span>
                      <div
                        className={styles.barTrack}
                        style={{ height: `${varianceMetrics.barHeight(varianceMetrics.avgWestern)}px` }}
                      >
                        <div
                          className={`${styles.barFill} ${styles.barFillWestern}`}
                          style={{ height: '100%' }}
                        />
                      </div>
                      <span className={styles.barLabelBottom}>Âu — Mỹ</span>
                      <span className={`${styles.barSubDiff} ${styles.metricDiffBlue}`}>
                        {varianceMetrics.westernDiff}%
                      </span>
                    </div>

                    {/* Cột Đông Bắc Á */}
                    <div className={styles.barCol}>
                      <span className={styles.barValueTop}>
                        {formatVnd(varianceMetrics.avgEastAsia)}
                      </span>
                      <div
                        className={styles.barTrack}
                        style={{ height: `${varianceMetrics.barHeight(varianceMetrics.avgEastAsia)}px` }}
                      >
                        <div
                          className={`${styles.barFill} ${styles.barFillEastAsia}`}
                          style={{ height: '100%' }}
                        />
                      </div>
                      <span className={styles.barLabelBottom}>Đông Bắc Á</span>
                      <span className={`${styles.barSubDiff} ${styles.metricDiffPurple}`}>
                        {varianceMetrics.eastAsiaDiff}%
                      </span>
                    </div>

                    {/* Cột Nội địa */}
                    <div className={styles.barCol}>
                      <span className={styles.barValueTop}>
                        {formatVnd(varianceMetrics.avgDomestic)}
                      </span>
                      <div
                        className={styles.barTrack}
                        style={{ height: `${varianceMetrics.barHeight(varianceMetrics.avgDomestic)}px` }}
                      >
                        <div
                          className={`${styles.barFill} ${styles.barFillDomestic}`}
                          style={{ height: '100%' }}
                        />
                      </div>
                      <span className={styles.barLabelBottom}>Nội địa</span>
                      <span className={`${styles.barSubDiff} ${styles.metricDiffGreen}`}>
                        {varianceMetrics.domesticDiff}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Chart 2: Phân bổ Chiết khấu theo Khu vực */}
                <div className={styles.chartCard}>
                  <div className={styles.chartHeader}>
                    <h3 className={styles.chartTitle}>
                      <span>📍</span> Phân bổ Mức chiết khấu & Biến động theo Khu vực
                    </h3>
                    <span className={styles.chartSub}>% Chiết khấu bình quân</span>
                  </div>

                  <div className={styles.areaList}>
                    {varianceMetrics.areaList.map((area) => (
                      <div key={area.name} className={styles.areaRow}>
                        <div className={styles.areaMeta}>
                          <span className={styles.areaName}>
                            <span>•</span> {area.name} ({area.count} cấu hình)
                          </span>
                          <span className={styles.areaDiscountTag}>-{area.avgDiscount}%</span>
                        </div>
                        <div className={styles.areaBarTrack}>
                          <div
                            className={styles.areaBarFill}
                            style={{
                              width: `${Math.min(
                                (area.avgDiscount / varianceMetrics.maxAreaDiscount) * 100,
                                100
                              )}%`,
                            }}
                          />
                        </div>
                        <div className={styles.areaSubDetails}>
                          <span>Dải giá: {formatVnd(area.minPrice)}</span>
                          <span>→ {formatVnd(area.maxPrice)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'exceptions' && exceptionMetrics && (
            <div className={styles.chartsGrid}>
              <div className={styles.chartCard}>
                <div className={styles.chartHeader}>
                  <h3 className={styles.chartTitle}>
                    <span>⚖️</span> Phân loại Mức độ Rủi ro Ngoại lệ Giá
                  </h3>
                  <span className={styles.chartSub}>Mức giảm TB: {exceptionMetrics.avgDiscountRate}%</span>
                </div>
                <div className={styles.riskGrid}>
                  <div className={`${styles.riskBox} ${styles.riskHigh}`}>
                    <span className={styles.riskCount}>{exceptionMetrics.highRisk}</span>
                    <span className={styles.riskLabel}>Rủi ro Cao</span>
                    <small>Cần TGĐ duyệt</small>
                  </div>
                  <div className={`${styles.riskBox} ${styles.riskMed}`}>
                    <span className={styles.riskCount}>{exceptionMetrics.medRisk}</span>
                    <span className={styles.riskLabel}>Rủi ro Vừa</span>
                    <small>Trưởng BP duyệt</small>
                  </div>
                  <div className={`${styles.riskBox} ${styles.riskLow}`}>
                    <span className={styles.riskCount}>{exceptionMetrics.lowRisk}</span>
                    <span className={styles.riskLabel}>Rủi ro Thấp</span>
                    <small>Trong hạn mức</small>
                  </div>
                </div>
              </div>

              <div className={styles.chartCard}>
                <div className={styles.chartHeader}>
                  <h3 className={styles.chartTitle}>
                    <span>📑</span> Lý do Phê duyệt Ngoại lệ Phổ biến
                  </h3>
                  <span className={styles.chartSub}>Top nguyên nhân hồ sơ</span>
                </div>
                <div className={styles.areaList}>
                  {exceptionMetrics.topReasons.map((item, idx) => (
                    <div key={idx} className={styles.areaRow}>
                      <div className={styles.areaMeta}>
                        <span className={styles.areaName}>{item.reason}</span>
                        <span className={styles.areaDiscountTag}>{item.qty} hồ sơ</span>
                      </div>
                      <div className={styles.areaBarTrack}>
                        <div
                          className={styles.areaBarFill}
                          style={{
                            width: `${(item.qty / exceptionMetrics.count) * 100}%`,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
