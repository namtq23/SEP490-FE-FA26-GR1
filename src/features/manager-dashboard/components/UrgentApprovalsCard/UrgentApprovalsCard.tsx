import { useNavigate } from 'react-router-dom';
import { Button, Badge, DataTable } from '@/components';
import type { Column } from '@/components/DataTable';
import type { ManagerPendingApprovalItem } from '../../services/manager-dashboard.types';
import type { UrgencyFilter } from '../../hooks/useManagerDashboard';
import styles from './UrgentApprovalsCard.module.css';

interface UrgentApprovalsCardProps {
  items: ManagerPendingApprovalItem[];
  loading?: boolean;
  actionLoading?: boolean;
  filterUrgency: UrgencyFilter;
  onFilterChange: (filter: UrgencyFilter) => void;
  search: string;
  onSearchChange: (val: string) => void;
  allCount: number;
  urgentCount: number;
  slaOverdueCount: number;
  onQuickApprove: (id: string, hotelName: string) => void;
  onReturn: (item: ManagerPendingApprovalItem) => void;
}

export function UrgentApprovalsCard({
  items,
  loading = false,
  actionLoading = false,
  filterUrgency,
  onFilterChange,
  search,
  onSearchChange,
  allCount,
  urgentCount,
  slaOverdueCount,
  onQuickApprove,
  onReturn,
}: UrgentApprovalsCardProps) {
  const navigate = useNavigate();

  const columns: Column<ManagerPendingApprovalItem>[] = [
    {
      key: 'hotelName',
      header: 'Khách sạn & Khu vực',
      width: '26%',
      render: (row) => (
        <div className={styles.hotelCell}>
          <span className={styles.hotelName}>{row.hotelName}</span>
          <div className={styles.hotelSub}>
            <span className={styles.starRating}>{'★'.repeat(row.star)}</span>
            <span>•</span>
            <span>{row.area}</span>
            {row.fiveStarClass && (
              <Badge variant="primary">5★ {row.fiveStarClass === 'international' ? 'Quốc tế' : 'Nội địa'}</Badge>
            )}
            {row.isUrgent && <Badge variant="danger">Gấp</Badge>}
          </div>
        </div>
      ),
    },
    {
      key: 'sheetCode',
      header: 'Mã & Mùa áp dụng',
      width: '22%',
      render: (row) => (
        <div className={styles.seasonCell}>
          <span className={styles.sheetCode}>{row.sheetCode}</span>
          <span className={styles.seasonName}>{row.seasonName}</span>
          <div className={styles.hotelSub}>
            <Badge variant={row.seasonType === 'peak' ? 'warning' : 'default'}>
              {row.seasonType === 'peak' ? 'Cao điểm' : 'Thấp điểm'}
            </Badge>
            <span>{row.roomCount} hạng phòng</span>
          </div>
        </div>
      ),
    },
    {
      key: 'submittedBy',
      header: 'Staff & Thời gian chờ',
      width: '18%',
      render: (row) => (
        <div className={styles.submitterCell}>
          <span className={styles.submitterName}>{row.submittedBy.name}</span>
          {row.waitingHours >= 24 ? (
            <span className={styles.slaWarning}>
              ⚠️ Chờ {row.waitingHours}h (Quá SLA 24h)
            </span>
          ) : (
            <span className={styles.waitTime}>Chờ {row.waitingHours} giờ</span>
          )}
        </div>
      ),
    },
    {
      key: 'pdfFileName',
      header: 'Hợp đồng gốc',
      width: '14%',
      render: (row) => (
        <div className={styles.pdfCell} title={row.pdfFileName}>
          <span>📄</span>
          <span>{row.pdfFileName || 'HopDong.pdf'}</span>
        </div>
      ),
    },
    {
      key: 'actions',
      header: <div style={{ textAlign: 'right' }}>Thao tác Manager</div>,
      width: '20%',
      align: 'right',
      render: (row) => (
        <div className={styles.actionsCell}>
          <Button
            variant="primary"
            size="sm"
            disabled={actionLoading}
            onClick={() => onQuickApprove(String(row.id), row.hotelName)}
            title="Duyệt nhanh bảng giá"
          >
            ✓ Duyệt
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={actionLoading}
            onClick={() => onReturn(row)}
            title="Trả lại kèm lý do"
          >
            ✕ Trả về
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/approval/${row.id}`)}
            title="Mở màn hình so sánh song song với PDF"
          >
            So sánh PDF →
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <span className={styles.titleIcon}>📋</span>
          <div>
            <h3 className={styles.title}>Hàng đợi Bảng giá Cần Duyệt Gấp (Pending Price Sheets)</h3>
            <div className={styles.subtitle}>
              Các bảng giá do nhân viên Lưu trú nhập cần Manager đối chiếu và phê duyệt trước khi áp dụng cho Báo giá Tour
            </div>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => navigate('/approval')}>
          Vào hàng đợi đầy đủ ({allCount}) →
        </Button>
      </div>

      <div className={styles.filterRow}>
        <div className={styles.chips}>
          <button
            type="button"
            className={`${styles.chipBtn} ${filterUrgency === 'all' ? styles.chipBtnActive : ''}`}
            onClick={() => onFilterChange('all')}
          >
            Tất cả ({allCount})
          </button>
          <button
            type="button"
            className={`${styles.chipBtn} ${filterUrgency === 'urgent' ? styles.chipBtnActive : ''}`}
            onClick={() => onFilterChange('urgent')}
          >
            🔥 Khẩn cấp ({urgentCount})
          </button>
          <button
            type="button"
            className={`${styles.chipBtn} ${filterUrgency === 'sla_overdue' ? styles.chipBtnActive : ''}`}
            onClick={() => onFilterChange('sla_overdue')}
          >
            ⚠️ Quá hạn SLA &gt;24h ({slaOverdueCount})
          </button>
        </div>

        <div className={styles.searchBox}>
          <span className={styles.searchIcon}>🔍</span>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="Tìm theo khách sạn, mã, khu vực..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      <DataTable<ManagerPendingApprovalItem>
        columns={columns}
        rows={items}
        loading={loading}
        emptyMessage="Không có bảng giá nào cần duyệt trong danh mục lọc hiện tại."
      />

      <div className={styles.footer}>
        <span className={styles.footerNote}>
          💡 Gợi ý: Bấm <strong>"So sánh PDF →"</strong> để mở giao diện đối chiếu song song 2 màn hình giữa Bảng giá phòng và Bản scan Hợp đồng PDF gốc.
        </span>
        <Button variant="ghost" size="sm" onClick={() => navigate('/approval')}>
          Xem toàn bộ danh sách duyệt →
        </Button>
      </div>
    </div>
  );
}
