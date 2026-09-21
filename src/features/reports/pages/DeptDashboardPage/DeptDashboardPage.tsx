import { useNavigate } from 'react-router-dom';
import { Button, Spinner } from '@/components';
import { useDeptDashboard } from '../../hooks/useDeptDashboard';
import { DeptKpiStats, SeasonProgressBoard, StaffPerformance } from '../../components';
import styles from './DeptDashboardPage.module.css';

export function DeptDashboardPage() {
  const navigate = useNavigate();
  const {
    summary,
    seasonProgress,
    staffPerformance,
    loading,
    error,
    timeRange,
    setTimeRange,
    reload,
  } = useDeptDashboard();

  if (loading && !summary) {
    return (
      <div className={styles.loadingWrap}>
        <Spinner text="Đang tải dữ liệu Bảng điều khiển Trưởng bộ phận..." />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.avatarPill}>🏢</div>
          <div>
            <h1 className={styles.title}>Bảng điều khiển Giám sát & Quản lý Định giá</h1>
            <p className={styles.subtitle}>
              Trưởng bộ phận Lưu trú • Theo dõi tiến độ phủ giá mùa, hiệu suất nhân viên & phê duyệt bảng giá
            </p>
          </div>
        </div>

        <div className={styles.actionsBar}>
          <div className={styles.timeFilter}>
            <button
              type="button"
              className={`${styles.timeBtn} ${timeRange === 'week' ? styles.timeBtnActive : ''}`}
              onClick={() => setTimeRange('week')}
            >
              Tuần
            </button>
            <button
              type="button"
              className={`${styles.timeBtn} ${timeRange === 'month' ? styles.timeBtnActive : ''}`}
              onClick={() => setTimeRange('month')}
            >
              Tháng
            </button>
            <button
              type="button"
              className={`${styles.timeBtn} ${timeRange === 'quarter' ? styles.timeBtnActive : ''}`}
              onClick={() => setTimeRange('quarter')}
            >
              Quý
            </button>
          </div>

          <Button variant="ghost" size="sm" onClick={reload}>
            🔄 Làm mới
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/department/reports')}
          >
            📑 Báo cáo chuyên sâu
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate('/approval')}
          >
            ✅ Duyệt bảng giá ({summary?.pendingApprovalCount ?? 0})
          </Button>
        </div>
      </header>

      {error && <div className={styles.errorWrap}>Có lỗi xảy ra: {error}</div>}

      {/* KPI Cards */}
      {summary && <DeptKpiStats summary={summary} />}

      {/* Season Progress */}
      {seasonProgress && <SeasonProgressBoard data={seasonProgress} />}

      {/* Staff Performance */}
      <StaffPerformance items={staffPerformance} />
    </div>
  );
}
