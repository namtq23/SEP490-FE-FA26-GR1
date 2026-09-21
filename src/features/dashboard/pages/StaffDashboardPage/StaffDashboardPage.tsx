import { useState } from 'react';
import { Button, Spinner } from '@/components';
import { useAuth } from '@/app/authContext';
import { useStaffDashboard } from '../../hooks/useStaffDashboard';
import {
  StatCard,
  ActionRequiredTable,
  ProgressOverview,
  RecentActivities,
  QuickCreateModal,
  FeedbackDetailModal,
} from '../../components';
import type { ActionItemPriceSheet, PriceSheetStatus } from '../../services/dashboard.types';
import styles from './StaffDashboardPage.module.css';

export function StaffDashboardPage() {
  const { user } = useAuth();
  const {
    summary,
    actionItems,
    seasonCoverage,
    recentActivities,
    hotelOptions,
    seasonOptions,
    loading,
    itemsLoading,
    error,
    timeRange,
    setTimeRange,
    statusFilter,
    setStatusFilter,
    search,
    setSearch,
    quickCreate,
    reload,
  } = useStaffDashboard();

  const [isQuickCreateOpen, setIsQuickCreateOpen] = useState(false);
  const [selectedFeedbackItem, setSelectedFeedbackItem] = useState<ActionItemPriceSheet | null>(null);

  if (loading && !summary) {
    return (
      <div className={styles.loadingContainer}>
        <Spinner text="Đang tải dữ liệu Bảng điều khiển Nhân viên Lưu trú..." />
      </div>
    );
  }

  const handleStatCardClick = (status: PriceSheetStatus) => {
    setStatusFilter(status);
  };

  return (
    <div className={styles.dashboard}>
      {/* Welcome Banner / Header */}
      <header className={styles.header}>
        <div className={styles.welcomeSection}>
          <div className={styles.avatarPill}>
            <span className={styles.avatarIcon}>🏨</span>
            <span className={styles.deptBadge}>{user?.department ?? 'Lưu trú'}</span>
          </div>
          <div>
            <h1 className={styles.title}>
              Xin chào, {user?.name ?? 'Nhân viên Lưu trú'}!
            </h1>
            <p className={styles.subtitle}>
              Bảng điều khiển công việc nhập liệu • Theo dõi tiến độ định giá & xử lý bảng giá đa chiều.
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

          <Button
            variant="ghost"
            size="sm"
            onClick={reload}
            title="Tải lại dữ liệu mới nhất"
          >
            🔄 Làm mới
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsQuickCreateOpen(true)}
          >
            + Nhập bảng giá mới
          </Button>
        </div>
      </header>

      {error && <div className={styles.errorAlert}>⚠️ {error}</div>}

      {/* KPI Stats Grid */}
      <section className={styles.statsGrid}>
        <StatCard
          title="Bảng giá cần sửa"
          value={summary?.returnedCount ?? 0}
          unit="bảng giá"
          icon="⚠️"
          variant="danger"
          badgeText="Cần xử lý gấp"
          subtitle="Manager trả về yêu cầu kiểm tra lại giá/phụ thu"
          isActive={statusFilter === 'returned'}
          onClick={() => handleStatCardClick('returned')}
        />

        <StatCard
          title="Bản nháp đang làm"
          value={summary?.draftCount ?? 0}
          unit="bảng giá"
          icon="📝"
          variant="primary"
          badgeText="Đang nhập"
          subtitle="Các ma trận giá phòng chưa hoàn tất nộp duyệt"
          isActive={statusFilter === 'draft'}
          onClick={() => handleStatCardClick('draft')}
        />

        <StatCard
          title="Chờ phê duyệt"
          value={summary?.pendingCount ?? 0}
          unit="bảng giá"
          icon="⏳"
          variant="warning"
          badgeText="Trong hàng đợi"
          subtitle="Đã gửi duyệt cho Manager kiểm tra đối chiếu"
          isActive={statusFilter === 'pending'}
          onClick={() => handleStatCardClick('pending')}
        />

        <StatCard
          title="Đã phê duyệt"
          value={summary?.approvedCount ?? 0}
          unit="bảng giá"
          icon="✅"
          variant="success"
          badgeText="Đang hiệu lực"
          subtitle="Sẵn sàng cung cấp cho Seller tính toán báo giá"
          isActive={statusFilter === 'approved'}
          onClick={() => handleStatCardClick('approved')}
        />

        <StatCard
          title="Độ bao phủ giá mùa"
          value={`${summary?.seasonRateCoveragePercent ?? 0}%`}
          icon="📊"
          variant="info"
          badgeText={`${summary?.totalAssignedHotels ?? 0} Khách sạn`}
          subtitle="Tỷ lệ hoàn thành nhập giá Mùa Hè Cao Điểm 2026"
        />
      </section>

      {/* Main Content Layout (2 columns) */}
      <div className={styles.mainGrid}>
        {/* Left Column (Table of Action Items) */}
        <div className={styles.mainColumn}>
          <ActionRequiredTable
            items={actionItems}
            loading={itemsLoading}
            currentFilter={statusFilter}
            onFilterChange={setStatusFilter}
            search={search}
            onSearchChange={setSearch}
            summary={summary}
            onViewFeedback={(item) => setSelectedFeedbackItem(item)}
            onQuickCreate={() => setIsQuickCreateOpen(true)}
          />
        </div>

        {/* Right Column (Widgets) */}
        <aside className={styles.sideColumn}>
          <ProgressOverview
            coverage={seasonCoverage}
            summary={summary}
          />

          <RecentActivities
            activities={recentActivities}
            onSelectActivity={(act) => {
              if (act.type === 'returned' && act.targetId) {
                const found = actionItems.find((i) => i.id === act.targetId);
                if (found) setSelectedFeedbackItem(found);
              }
            }}
          />
        </aside>
      </div>

      {/* Quick Create Price Sheet Modal */}
      <QuickCreateModal
        isOpen={isQuickCreateOpen}
        onClose={() => setIsQuickCreateOpen(false)}
        hotelOptions={hotelOptions}
        seasonOptions={seasonOptions}
        onSubmit={async (input) => {
          await quickCreate(input);
          alert('Khởi tạo bảng giá nháp thành công! Bạn có thể bắt đầu điền ma trận giá.');
        }}
      />

      {/* Feedback Detail Modal */}
      <FeedbackDetailModal
        item={selectedFeedbackItem}
        onClose={() => setSelectedFeedbackItem(null)}
        onOpenEditor={(item) => {
          alert(`Mở ma trận nhập giá cho: ${item.hotelName} (${item.seasonName})`);
        }}
      />
    </div>
  );
}
