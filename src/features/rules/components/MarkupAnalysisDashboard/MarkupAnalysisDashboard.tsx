import { useState } from 'react';
import { Badge, Spinner } from '@/components';
import { useMarkupAnalysis } from '../../hooks/useMarkupAnalysis';
import type { MarkupAnalysisItem } from '../../services/rule.types';
import styles from './MarkupAnalysisDashboard.module.css';

export function MarkupAnalysisDashboard() {
  const { data, loading, query, setQuery } = useMarkupAnalysis();
  const [hoveredItem, setHoveredItem] = useState<MarkupAnalysisItem | null>(null);

  if (loading && !data) {
    return (
      <div style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
        <Spinner size="md" />
        <div style={{ marginTop: 'var(--space-2)', fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)' }}>
          Đang tải dữ liệu phân tích Markup & Tour...
        </div>
      </div>
    );
  }

  const items = data?.items ?? [];

  // Helper formatting currency
  const formatBillionVnd = (amount: number) => {
    return (amount / 1000000000).toFixed(2) + ' tỷ đ';
  };

  const getStatusBadge = (status: MarkupAnalysisItem['status']) => {
    switch (status) {
      case 'exceeded':
        return <Badge variant="success">▲ Vượt chỉ tiêu</Badge>;
      case 'on_track':
        return <Badge variant="primary">✓ Đạt chuẩn</Badge>;
      case 'warning':
        return <Badge variant="warning">⚠️ Cảnh báo xói mòn</Badge>;
      case 'critical':
        return <Badge variant="danger">✕ Nguy cấp (Hụt biên độ)</Badge>;
    }
  };

  // Dimensions for Chart
  const svgWidth = 820;
  const svgHeight = 250;
  const paddingLeft = 55;
  const paddingRight = 30;
  const paddingTop = 35;
  const paddingBottom = 45;
  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const maxPercent = 25; // Y-axis max 25%

  const getY = (val: number) => {
    return paddingTop + chartHeight - (val / maxPercent) * chartHeight;
  };

  return (
    <div className={styles.dashboard}>
      {/* Top Filter & Title Bar */}
      <div className={styles.topBar}>
        <div className={styles.intro}>
          <div className={styles.title}>
            <span>📊</span>
            <span>Giám sát Biên độ Lợi nhuận (Markup Policy & Tour Analytics)</span>
          </div>
          <div className={styles.subtitle}>
            Đối chiếu tỷ lệ Markup mục tiêu vs Markup thực tế chốt trên số lượng tour, cảnh báo ăn mòn lợi nhuận và giải pháp điều hành cho Manager.
          </div>
        </div>

        <div className={styles.filters}>
          <select
            className={styles.select}
            value={query.season ?? 'all'}
            onChange={(e) => setQuery((prev) => ({ ...prev, season: e.target.value }))}
            title="Lọc theo mùa du lịch"
          >
            <option value="all">Tất cả mùa du lịch</option>
            <option value="Cao Điểm">Mùa Cao Điểm Hè</option>
            <option value="Thấp Điểm">Mùa Thấp Điểm</option>
          </select>

          <select
            className={styles.select}
            value={query.starRating ?? 'all'}
            onChange={(e) => setQuery((prev) => ({ ...prev, starRating: e.target.value }))}
            title="Lọc theo hạng sao khách sạn"
          >
            <option value="all">Tất cả hạng sao</option>
            <option value="5">Khách sạn 5★</option>
            <option value="4">Khách sạn 4★</option>
            <option value="3">Khách sạn 3★</option>
          </select>
        </div>
      </div>

      {/* KPI Cards Strip */}
      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <span className={styles.kpiLabel}>Markup Mục tiêu Chuẩn</span>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiNum}>{data?.avgTargetMargin ?? 13.8}%</span>
            <span className={`${styles.kpiDelta} ${styles.deltaPositive}`}>Định mức</span>
          </div>
          <span className={styles.kpiHint}>Mức biên độ sàn quy định cho các thị trường</span>
        </div>

        <div className={`${styles.kpiCard} ${styles.kpiCardSuccess}`}>
          <span className={styles.kpiLabel}>Markup Thực tế Bình quân</span>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiNum}>{data?.avgActualMargin ?? 13.3}%</span>
            <span className={`${styles.kpiDelta} ${styles.deltaPositive}`}>Thực tế</span>
          </div>
          <span className={styles.kpiHint}>Biên lợi nhuận trung bình đã xuất bán cho khách</span>
        </div>

        <div
          className={`${styles.kpiCard} ${
            (data?.overallVariance ?? 0) < 0 ? styles.kpiCardWarning : styles.kpiCardSuccess
          }`}
        >
          <span className={styles.kpiLabel}>Chênh lệch Toàn hệ thống (Variance)</span>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiNum}>
              {(data?.overallVariance ?? 0) > 0 ? `+${data?.overallVariance}%` : `${data?.overallVariance}%`}
            </span>
            <span
              className={`${styles.kpiDelta} ${
                (data?.overallVariance ?? 0) >= 0 ? styles.deltaPositive : styles.deltaNegative
              }`}
            >
              {(data?.overallVariance ?? 0) >= 0 ? '▲ Đạt biên độ' : '▼ Bị xói mòn'}
            </span>
          </div>
          <span className={styles.kpiHint}>
            {(data?.overallVariance ?? 0) >= 0
              ? 'Tỷ lệ bảo toàn lợi nhuận đạt mức an toàn'
              : 'Có dấu hiệu hạ giá cạnh tranh làm giảm biên lợi nhuận'}
          </span>
        </div>

        <div className={`${styles.kpiCard} ${styles.kpiCardDanger}`}>
          <span className={styles.kpiLabel}>Tổng số Tour & Cảnh báo Sàn</span>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiNum}>{data?.totalToursCount ?? 0}</span>
            <span className={`${styles.kpiDelta} ${styles.deltaNegative}`}>
              {data?.criticalToursCount ?? 0} tour nguy cấp
            </span>
          </div>
          <span className={styles.kpiHint}>
            {data?.warningToursCount ?? 0} tour bị cảnh báo xói mòn cần Manager can thiệp
          </span>
        </div>
      </div>

      {/* Chart Section */}
      <div className={styles.chartBox}>
        <div className={styles.chartHeader}>
          <div className={styles.chartTitle}>
            <span>📈</span>
            <span>Biểu đồ So sánh Markup Mục tiêu vs Thực tế & Phân bổ Lượng Tour</span>
          </div>
          <div className={styles.chartLegend}>
            <div className={styles.legendItem}>
              <div className={`${styles.legendDot} ${styles.dotTarget}`} />
              <span>Markup Mục tiêu (%)</span>
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.legendDot} ${styles.dotActualGood}`} />
              <span>Thực tế đạt chuẩn (%)</span>
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.legendDot} ${styles.dotActualBad}`} />
              <span>Thực tế hụt chuẩn (%)</span>
            </div>
            <div className={styles.legendItem}>
              <div className={`${styles.legendDot} ${styles.dotTours}`} />
              <span>Số lượng tour đã bán</span>
            </div>
          </div>
        </div>

        <div className={styles.svgContainer}>
          <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} width="100%" height={svgHeight}>
            {/* Background grid lines */}
            {[0, 5, 10, 15, 20, 25].map((val) => {
              const y = getY(val);
              return (
                <g key={val}>
                  <line
                    x1={paddingLeft}
                    y1={y}
                    x2={svgWidth - paddingRight}
                    y2={y}
                    stroke="var(--color-line)"
                    strokeDasharray={val === 0 ? 'none' : '3 3'}
                    strokeWidth={val === 0 ? 1.5 : 1}
                  />
                  <text
                    x={paddingLeft - 8}
                    y={y + 4}
                    fontSize={11}
                    fill="var(--color-ink-soft)"
                    textAnchor="end"
                    fontFamily="var(--font-mono)"
                  >
                    {val}%
                  </text>
                </g>
              );
            })}

            {/* Clusters of Bars */}
            {items.map((item, idx) => {
              const clusterWidth = chartWidth / items.length;
              const clusterX = paddingLeft + idx * clusterWidth;
              const barWidth = Math.min(26, clusterWidth * 0.32);
              const barTargetX = clusterX + clusterWidth * 0.22 - barWidth / 2;
              const barActualX = clusterX + clusterWidth * 0.62 - barWidth / 2;

              const targetY = getY(item.targetMarginPercent);
              const actualY = getY(item.actualMarginPercent);
              const targetH = getY(0) - targetY;
              const actualH = getY(0) - actualY;

              const isGood = item.variancePercent >= 0;
              const actualFill = isGood ? 'var(--color-success)' : 'var(--color-danger)';

              return (
                <g
                  key={item.id}
                  onMouseEnter={() => setHoveredItem(item)}
                  onMouseLeave={() => setHoveredItem(null)}
                  style={{ cursor: 'pointer' }}
                >
                  {/* Hover background */}
                  {hoveredItem?.id === item.id && (
                    <rect
                      x={clusterX + 4}
                      y={paddingTop}
                      width={clusterWidth - 8}
                      height={chartHeight}
                      fill="var(--color-primary-weak)"
                      opacity={0.4}
                      rx={4}
                    />
                  )}

                  {/* Target Bar */}
                  <rect
                    x={barTargetX}
                    y={targetY}
                    width={barWidth}
                    height={targetH}
                    fill="var(--color-primary)"
                    rx={3}
                  />
                  <text
                    x={barTargetX + barWidth / 2}
                    y={targetY - 5}
                    fontSize={10}
                    fill="var(--color-primary)"
                    fontWeight={600}
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                  >
                    {item.targetMarginPercent}%
                  </text>

                  {/* Actual Bar */}
                  <rect
                    x={barActualX}
                    y={actualY}
                    width={barWidth}
                    height={actualH}
                    fill={actualFill}
                    rx={3}
                  />
                  <text
                    x={barActualX + barWidth / 2}
                    y={actualY - 5}
                    fontSize={10}
                    fill={actualFill}
                    fontWeight={700}
                    textAnchor="middle"
                    fontFamily="var(--font-mono)"
                  >
                    {item.actualMarginPercent}%
                  </text>

                  {/* Tour Count Badge Bubble on top */}
                  <g transform={`translate(${clusterX + clusterWidth / 2}, ${Math.min(targetY, actualY) - 22})`}>
                    <rect
                      x={-28}
                      y={-8}
                      width={56}
                      height={16}
                      rx={8}
                      fill="var(--color-surface)"
                      stroke="var(--color-line-strong)"
                      strokeWidth={1}
                    />
                    <text
                      x={0}
                      y={4}
                      fontSize={10}
                      fontWeight={700}
                      fill="var(--color-info)"
                      textAnchor="middle"
                      fontFamily="var(--font-mono)"
                    >
                      {item.tourCount} tour
                    </text>
                  </g>

                  {/* X-axis Label */}
                  <text
                    x={clusterX + clusterWidth / 2}
                    y={getY(0) + 16}
                    fontSize={10}
                    fontWeight={600}
                    fill="var(--color-ink)"
                    textAnchor="middle"
                  >
                    {item.segmentCode.split('-')[0]} {item.starRating}★
                  </text>
                  <text
                    x={clusterX + clusterWidth / 2}
                    y={getY(0) + 30}
                    fontSize={9}
                    fill="var(--color-ink-soft)"
                    textAnchor="middle"
                  >
                    {item.seasonType === 'peak' ? 'Cao Điểm' : 'Thấp Điểm'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Variance Analysis & Action Plan Table */}
      <div className={styles.tableBox}>
        <div className={styles.tableHeader}>
          <div className={styles.tableTitle}>
            <span>📋</span>
            <span>Bảng Phân Tích Chênh Lệch Lợi Nhuận & Giải Pháp Điều Hành (Action Plan)</span>
          </div>
          <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)' }}>
            Hiển thị <strong>{items.length}</strong> phân khúc theo dõi
          </span>
        </div>

        <table className={styles.varianceTable}>
          <thead>
            <tr>
              <th>Phân khúc thị trường & Hạng sao</th>
              <th>Mùa áp dụng</th>
              <th>Target Markup</th>
              <th>Thực tế đạt</th>
              <th>Chênh lệch (Variance)</th>
              <th>Số lượng Tour & Doanh thu</th>
              <th>Trạng thái</th>
              <th>Đánh giá & Giải pháp Manager</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id}>
                <td>
                  <div className={styles.segmentCell}>
                    <div className={styles.segmentName}>{row.segmentName}</div>
                    <span className={styles.starBadge}>{row.starRating}★ Khách sạn</span>
                  </div>
                </td>
                <td>
                  <div>{row.seasonName}</div>
                  <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>
                    {row.seasonType === 'peak' ? 'Mùa Cao Điểm' : 'Mùa Thấp Điểm'}
                  </span>
                </td>
                <td>
                  <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-primary)' }}>
                    {row.targetMarginPercent.toFixed(1)}%
                  </strong>
                </td>
                <td>
                  <strong
                    style={{
                      fontFamily: 'var(--font-mono)',
                      color: row.variancePercent >= 0 ? 'var(--color-success)' : 'var(--color-danger)',
                    }}
                  >
                    {row.actualMarginPercent.toFixed(1)}%
                  </strong>
                </td>
                <td>
                  <span
                    className={`${styles.varianceBadge} ${
                      row.variancePercent >= 0 ? styles.varPositive : styles.varNegative
                    }`}
                  >
                    {row.variancePercent >= 0 ? `▲ +${row.variancePercent}%` : `▼ ${row.variancePercent}%`}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                    <span className={styles.tourBadge}>{row.tourCount} tour chốt</span>
                    <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>
                      Doanh thu: {formatBillionVnd(row.totalRevenueVnd)}
                    </span>
                  </div>
                </td>
                <td>{getStatusBadge(row.status)}</td>
                <td>
                  <div className={styles.solutionBox}>
                    <div className={styles.riskText}>⚠️ {row.riskAssessment}</div>
                    <div className={styles.solutionText}>💡 Giải pháp: {row.suggestedSolution}</div>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Guideline Footnote */}
      <div className={styles.guidelineNote}>
        <strong>📌 Nguyên tắc Kiểm soát Trần &amp; Sàn Markup trong Hệ thống ERP Báo giá:</strong>
        <div>
          Hệ thống áp dụng trần và sàn Markup tự động khi Seller tạo báo giá tour (<code>/quotes</code>).
          Khi tỷ lệ chốt thấp hơn mức <strong>Target Margin</strong> quy định, hệ thống phát cảnh báo xói mòn lợi nhuận.
          Nếu thấp hơn <strong>Sàn bắt buộc (Hard Floor)</strong>, quy trình phê duyệt sẽ tự động kích hoạt và bắt buộc
          phải có chữ ký duyệt của <strong>Manager Lưu trú &amp; Định giá</strong> mới được xuất file báo giá gửi khách.
        </div>
      </div>
    </div>
  );
}
