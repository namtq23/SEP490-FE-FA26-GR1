import { Button, Badge, DataTable } from '@/components';
import type { Column } from '@/components/DataTable';
import type {
  ActionItemPriceSheet,
  PriceSheetStatus,
  StaffDashboardSummary,
} from '../../services/dashboard.types';
import styles from './ActionRequiredTable.module.css';

interface Props {
  items: ActionItemPriceSheet[];
  loading?: boolean;
  currentFilter: PriceSheetStatus | 'all';
  onFilterChange: (status: PriceSheetStatus | 'all') => void;
  search: string;
  onSearchChange: (search: string) => void;
  summary?: StaffDashboardSummary;
  onViewFeedback: (item: ActionItemPriceSheet) => void;
  onQuickCreate: () => void;
}

export function ActionRequiredTable({
  items,
  loading = false,
  currentFilter,
  onFilterChange,
  search,
  onSearchChange,
  summary,
  onViewFeedback,
  onQuickCreate,
}: Props) {
  const getBadgeVariant = (status: PriceSheetStatus) => {
    switch (status) {
      case 'returned':
        return 'danger';
      case 'pending':
        return 'warning';
      case 'draft':
        return 'default';
      case 'approved':
        return 'success';
    }
  };

  const getStatusLabel = (status: PriceSheetStatus) => {
    switch (status) {
      case 'returned':
        return 'Cần chỉnh sửa (Trả về)';
      case 'pending':
        return 'Đang chờ duyệt';
      case 'draft':
        return 'Bản nháp';
      case 'approved':
        return 'Đã phê duyệt';
    }
  };

  const columns: Column<ActionItemPriceSheet>[] = [
    {
      key: 'hotelName',
      header: 'Khách sạn & Khu vực',
      width: '28%',
      render: (row) => (
        <div className={styles.hotelCell}>
          <div className={styles.hotelHeader}>
            <span className={styles.hotelName}>{row.hotelName}</span>
            <span className={styles.starTag}>
              {'★'.repeat(row.hotelStar)}
              {row.fiveStarClass && (
                <span className={styles.classTag}>
                  {row.fiveStarClass === 'international' ? 'QT' : 'Local'}
                </span>
              )}
            </span>
          </div>
          <div className={styles.hotelMeta}>
            <span className={styles.areaBadge}>📍 {row.area}</span>
            <span className={styles.roomCount}>{row.totalRooms} hạng phòng</span>
            {row.sourcePdfName && (
              <span className={styles.pdfTag} title={row.sourcePdfName}>
                📄 PDF
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'seasonName',
      header: 'Mùa du lịch',
      width: '18%',
      render: (row) => (
        <div className={styles.seasonCell}>
          <span className={styles.seasonText}>{row.seasonName}</span>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '16%',
      render: (row) => (
        <Badge variant={getBadgeVariant(row.status)}>
          {getStatusLabel(row.status)}
        </Badge>
      ),
    },
    {
      key: 'note',
      header: 'Lý do / Phản hồi của Manager',
      width: '24%',
      render: (row) => {
        if (row.status === 'returned' && row.returnedReason) {
          return (
            <div className={styles.feedbackBox}>
              <p className={styles.feedbackText}>{row.returnedReason}</p>
              <button
                type="button"
                className={styles.viewMoreBtn}
                onClick={() => onViewFeedback(row)}
              >
                Xem chi tiết phản hồi →
              </button>
            </div>
          );
        }
        if (row.status === 'draft') {
          return <span className={styles.mutedText}>Đang hoàn thiện các ô giá</span>;
        }
        if (row.status === 'pending') {
          return <span className={styles.mutedText}>Đang trong hàng đợi kiểm duyệt</span>;
        }
        return <span className={styles.mutedText}>Đã sẵn sàng tạo báo giá tour</span>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '14%',
      align: 'right',
      render: (row) => {
        if (row.status === 'returned') {
          return (
            <div className={styles.actionGroup}>
              <Button
                variant="danger"
                size="sm"
                onClick={() => alert(`Mở trình soạn thảo bảng giá: ${row.hotelName}`)}
              >
                Sửa giá
              </Button>
            </div>
          );
        }
        if (row.status === 'draft') {
          return (
            <div className={styles.actionGroup}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => alert(`Tiếp tục nhập bảng giá: ${row.hotelName}`)}
              >
                Nhập tiếp
              </Button>
            </div>
          );
        }
        return (
          <div className={styles.actionGroup}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => alert(`Xem chi tiết bảng giá: ${row.hotelName}`)}
            >
              Chi tiết
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.topBar}>
        <div className={styles.tabList}>
          <button
            type="button"
            className={`${styles.tabBtn} ${currentFilter === 'returned' ? styles.tabActiveDanger : ''}`}
            onClick={() => onFilterChange('returned')}
          >
            ⚠️ Cần chỉnh sửa
            {summary && summary.returnedCount > 0 && (
              <span className={`${styles.countBadge} ${styles.countDanger}`}>
                {summary.returnedCount}
              </span>
            )}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${currentFilter === 'draft' ? styles.tabActive : ''}`}
            onClick={() => onFilterChange('draft')}
          >
            📝 Đang nhập dở
            {summary && (
              <span className={styles.countBadge}>{summary.draftCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${currentFilter === 'pending' ? styles.tabActiveWarning : ''}`}
            onClick={() => onFilterChange('pending')}
          >
            ⏳ Chờ duyệt
            {summary && (
              <span className={styles.countBadge}>{summary.pendingCount}</span>
            )}
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${currentFilter === 'approved' ? styles.tabActiveSuccess : ''}`}
            onClick={() => onFilterChange('approved')}
          >
            ✅ Đã duyệt
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${currentFilter === 'all' ? styles.tabActive : ''}`}
            onClick={() => onFilterChange('all')}
          >
            Tất cả
          </button>
        </div>

        <div className={styles.controls}>
          <div className={styles.searchWrapper}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Tìm khách sạn, khu vực, mùa..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {search && (
              <button
                type="button"
                className={styles.clearSearchBtn}
                onClick={() => onSearchChange('')}
              >
                ✕
              </button>
            )}
          </div>
          <Button variant="primary" size="sm" onClick={onQuickCreate}>
            + Nhập bảng giá mới
          </Button>
        </div>
      </div>

      <div className={styles.tableCard}>
        <DataTable
          columns={columns as unknown as Column<Record<string, unknown>>[]}
          rows={items as unknown as Record<string, unknown>[]}
          loading={loading}
          emptyMessage="Không có bảng giá nào trong danh mục này."
        />
      </div>
    </div>
  );
}
