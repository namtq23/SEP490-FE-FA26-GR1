import { useState } from 'react';
import { Button, Spinner, Badge } from '@/components';
import { useAuth } from '@/app/authContext';
import { useManagerDashboard } from '../../hooks/useManagerDashboard';
import {
  ManagerKpiStats,
  UrgentApprovalsCard,
  PriceRuleHealthCard,
  SeasonCoverageCard,
  PartnerAlertsCard,
  ManagerRecentActivities,
  ManagerQuickActions,
  ManagerQuickReturnModal,
} from '../../components';
import type { ManagerPendingApprovalItem } from '../../services/manager-dashboard.types';
import styles from './ManagerDashboardPage.module.css';

export function ManagerDashboardPage() {
  const { user } = useAuth();
  const {
    summary,
    pendingApprovals,
    allPendingCount,
    urgentCount,
    slaOverdueCount,
    ruleHealth,
    seasonCoverage,
    partnerAlerts,
    recentActivities,
    loading,
    actionLoading,
    timeRange,
    setTimeRange,
    urgencyFilter,
    setUrgencyFilter,
    searchQuery,
    setSearchQuery,
    reload,
    quickApprove,
    returnSheet,
  } = useManagerDashboard();

  const [returnModalItem, setReturnModalItem] = useState<ManagerPendingApprovalItem | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleQuickApprove = async (id: string, hotelName: string) => {
    const res = await quickApprove(id);
    if (res.success) {
      showToast(`✓ ${res.message}`);
    } else {
      showToast(`✕ Lỗi phê duyệt bảng giá cho ${hotelName}`);
    }
  };

  const handleReturnConfirm = async (id: string, reason: string) => {
    const res = await returnSheet(id, reason);
    setReturnModalItem(null);
    if (res.success) {
      showToast(`✓ ${res.message}`);
    } else {
      showToast(`✕ Lỗi khi hoàn trả bảng giá`);
    }
  };

  if (loading && !summary) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner text="Đang tải dữ liệu Trung tâm Điều hành & Giám sát Định giá của Manager..." />
      </div>
    );
  }

  return (
    <div className={styles.page}>
      {/* Header / Welcome Area */}
      <header className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.userBadgeRow}>
            <span className={styles.avatarPill}>
              <span>🏨</span>
              <span>{user?.department ?? 'Lưu trú & Định giá'}</span>
            </span>
            <Badge variant="primary">Manager: {user?.name ?? 'Trần Thị Bích'}</Badge>
            <Badge variant="success">Quyền Phê Duyệt Cấp 1</Badge>
          </div>
          <h1 className={styles.title}>Trung tâm Điều hành &amp; Giám sát Định giá</h1>
          <p className={styles.subtitle}>
            Giám sát thời gian thực hàng đợi phê duyệt giá phòng, quy tắc tỷ suất lợi nhuận (Markup), tiến độ phủ giá mùa và mạng lưới nhà cung cấp dịch vụ du lịch.
          </p>
        </div>

        <div className={styles.controls}>
          <div className={styles.timeToggle}>
            <button
              type="button"
              className={`${styles.timeBtn} ${timeRange === 'week' ? styles.timeBtnActive : ''}`}
              onClick={() => setTimeRange('week')}
            >
              Tuần này
            </button>
            <button
              type="button"
              className={`${styles.timeBtn} ${timeRange === 'month' ? styles.timeBtnActive : ''}`}
              onClick={() => setTimeRange('month')}
            >
              Tháng này
            </button>
            <button
              type="button"
              className={`${styles.timeBtn} ${timeRange === 'quarter' ? styles.timeBtnActive : ''}`}
              onClick={() => setTimeRange('quarter')}
            >
              Quý này
            </button>
          </div>

          <Button variant="ghost" size="sm" onClick={reload} disabled={loading}>
            🔄 Làm mới
          </Button>
        </div>
      </header>

      {/* Tier 2: Executive KPI Strip */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTag}>
            <span className={styles.tagDot} />
            <span>CHỈ SỐ ĐIỀU HÀNH TRỌNG YẾU (OPERATIONAL KPIS)</span>
          </div>
          <div className={styles.sectionMeta}>
            <h2 className={styles.sectionTitle}>Hiệu suất Định giá &amp; Giám sát Toàn hệ thống</h2>
            <span className={styles.sectionSubtitle}>
              Cập nhật thời gian thực về khối lượng chờ duyệt, SLA phản hồi, quy tắc kích hoạt và độ phủ mùa
            </span>
          </div>
        </div>
        <ManagerKpiStats summary={summary} onSelectPending={() => setUrgencyFilter('all')} />
      </section>

      {/* Tier 3: Primary Work Desk - Urgent Approvals Queue (Full Width) */}
      <section className={`${styles.section} ${styles.sectionPrimaryWork}`}>
        <div className={styles.sectionHeader}>
          <div className={`${styles.sectionTag} ${styles.tagUrgent}`}>
            <span>🎯 KHU VỰC DUYỆT GIÁ TRỌNG TÂM (PRIMARY WORK QUEUE)</span>
          </div>
          <div className={styles.sectionMeta}>
            <h2 className={styles.sectionTitle}>Hàng đợi Bảng giá Cần Duyệt Gấp</h2>
            <span className={styles.sectionSubtitle}>
              Đối chiếu bảng giá phòng do nhân viên nhập với hợp đồng PDF gốc trước khi ban hành cho Sales
            </span>
          </div>
        </div>
        <UrgentApprovalsCard
          items={pendingApprovals}
          loading={loading}
          actionLoading={actionLoading}
          filterUrgency={urgencyFilter}
          onFilterChange={setUrgencyFilter}
          search={searchQuery}
          onSearchChange={setSearchQuery}
          allCount={allPendingCount}
          urgentCount={urgentCount}
          slaOverdueCount={slaOverdueCount}
          onQuickApprove={handleQuickApprove}
          onReturn={(item) => setReturnModalItem(item)}
        />
      </section>

      {/* Tier 4: Monitoring & Governance Hub (Two-Column Asymmetric Grid) */}
      <section className={styles.section}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTag}>
            <span>📊 GIÁM SÁT VẬN HÀNH &amp; QUẢN TRỊ RỦI RO (GOVERNANCE &amp; AUDIT)</span>
          </div>
          <div className={styles.sectionMeta}>
            <h2 className={styles.sectionTitle}>Độ phủ Mùa, Sức khỏe Quy tắc &amp; Mạng lưới Đối tác</h2>
            <span className={styles.sectionSubtitle}>
              Bảo đảm tính sẵn sàng của dữ liệu biểu giá mùa, kiểm soát ngoại lệ giá và rủi ro công nợ nhà cung cấp
            </span>
          </div>
        </div>

        <div className={styles.gridTwoCols}>
          <div className={styles.col}>
            {/* Season Coverage Progress */}
            <SeasonCoverageCard seasons={seasonCoverage} />

            {/* Pricing Rules & Exception Health */}
            <PriceRuleHealthCard
              ruleHealth={ruleHealth}
              activeExceptionsCount={summary?.activeExceptionsCount ?? 0}
            />
          </div>

          <div className={styles.col}>
            {/* Partner & Supplier Network Alerts */}
            <PartnerAlertsCard alerts={partnerAlerts} />

            {/* Recent Activities & Audit Trail */}
            <ManagerRecentActivities activities={recentActivities} />
          </div>
        </div>
      </section>

      {/* Tier 5: Quick Launcher Strip (Compact Navigation Dock) */}
      <section className={`${styles.section} ${styles.sectionLauncher}`}>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionTag}>
            <span>⚡ LỐI TẮT NGHIỆP VỤ (QUICK LAUNCHER)</span>
          </div>
          <div className={styles.sectionMeta}>
            <h2 className={styles.sectionTitle}>Chuyển hướng Nhanh phân hệ Quản trị</h2>
            <span className={styles.sectionSubtitle}>
              Truy cập 1-click đến các phân hệ phê duyệt, quản trị quy tắc giá, đối tác và khách sạn
            </span>
          </div>
        </div>
        <ManagerQuickActions />
      </section>

      {/* Modal Quick Return */}
      {returnModalItem && (
        <ManagerQuickReturnModal
          item={returnModalItem}
          loading={actionLoading}
          onClose={() => setReturnModalItem(null)}
          onConfirm={handleReturnConfirm}
        />
      )}

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className={styles.toast}>
          <span>🔔</span>
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
