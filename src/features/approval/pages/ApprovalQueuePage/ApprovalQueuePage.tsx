import { useNavigate } from 'react-router-dom';
import { Button, Badge, DataTable } from '@/components';
import type { Column } from '@/components';
import { useApprovalQueue } from '../../hooks/useApprovalQueue';
import { ApprovalStats } from '../../components/ApprovalStats';
import type { PriceApprovalSummary, ApprovalStatus } from '../../services/approval.types';
import styles from './ApprovalQueuePage.module.css';

export function ApprovalQueuePage() {
  const navigate = useNavigate();
  const {
    data,
    stats,
    loading,
    error,
    query,
    setStatusFilter,
    setSearch,
    reload,
  } = useApprovalQueue();

  const getStatusBadge = (status: ApprovalStatus) => {
    switch (status) {
      case 'pending':
        return <Badge variant="warning">⏳ Chờ duyệt</Badge>;
      case 'approved':
        return <Badge variant="success">✓ Đã duyệt</Badge>;
      case 'returned':
        return <Badge variant="danger">↩ Yêu cầu sửa</Badge>;
      case 'draft':
        return <Badge>Bản nháp</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const formatDateTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return `${d.toLocaleDateString('vi-VN')} ${d.toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit',
      })}`;
    } catch {
      return isoString;
    }
  };

  const columns: Column<PriceApprovalSummary>[] = [
    {
      key: 'sheetCode',
      header: 'Mã hồ sơ',
      width: '130px',
      render: (row) => (
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            color: 'var(--color-primary)',
          }}
        >
          {row.sheetCode}
        </span>
      ),
    },
    {
      key: 'hotelName',
      header: 'Khách sạn & Địa bàn',
      render: (row) => (
        <div className={styles.hotelCell}>
          <span className={styles.hotelName}>
            {row.hotelName}{' '}
            <span style={{ color: 'var(--color-accent)' }}>
              {'★'.repeat(row.star)}
            </span>
          </span>
          <span className={styles.hotelArea}>{row.area}</span>
        </div>
      ),
    },
    {
      key: 'seasonName',
      header: 'Mùa áp dụng',
      render: (row) => (
        <div>
          <div>{row.seasonName}</div>
          <Badge variant={row.seasonType === 'peak' ? 'danger' : 'info'}>
            {row.seasonType === 'peak' ? 'Cao điểm' : 'Thấp điểm'} ({row.seasonYear})
          </Badge>
        </div>
      ),
    },
    {
      key: 'submittedBy',
      header: 'Nhân viên nộp',
      render: (row) => (
        <div className={styles.staffCell}>
          <span className={styles.staffName}>{row.submittedBy.name}</span>
          <span className={styles.staffTime}>{formatDateTime(row.submittedAt)}</span>
        </div>
      ),
    },
    {
      key: 'totalRooms',
      header: 'Quy mô giá',
      width: '140px',
      render: (row) => (
        <div style={{ fontSize: 'var(--text-xs)' }}>
          <div>{row.totalRooms} hạng phòng</div>
          {row.offerCount > 0 && (
            <span style={{ color: 'var(--color-primary)', fontWeight: 500 }}>
              ★ {row.offerCount} giá offer
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '140px',
      render: (row) => getStatusBadge(row.status),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '140px',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant={row.status === 'pending' ? 'primary' : 'secondary'}
          onClick={() => navigate(`/approval/${row.id}`)}
        >
          {row.status === 'pending' ? 'Xem & Duyệt' : 'Xem chi tiết'}
        </Button>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>
            <span>✅</span>
            <span>Hàng đợi Phê duyệt Bảng giá (Price Approval)</span>
          </h1>
          <p className={styles.subtitle}>
            Dành cho <strong>Manager Lưu trú</strong> thẩm định bảng giá đa chiều do Staff nhập, đối soát tài liệu gốc và kích hoạt mức giá phục vụ báo giá tour.
          </p>
        </div>

        <Button variant="secondary" onClick={reload} disabled={loading}>
          🔄 Làm mới dữ liệu
        </Button>
      </header>

      {error && <div className={styles.errorBanner}>{error}</div>}

      <ApprovalStats
        stats={stats}
        currentFilter={query.status ?? 'all'}
        onSelectFilter={(st) => setStatusFilter(st)}
      />

      <div className={styles.filterCard}>
        <div className={styles.tabs}>
          <button
            type="button"
            className={`${styles.tab} ${query.status === 'all' ? styles.tabActive : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            Tất cả
            <span className={styles.tabBadge}>{stats.total}</span>
          </button>
          <button
            type="button"
            className={`${styles.tab} ${query.status === 'pending' ? styles.tabActive : ''}`}
            onClick={() => setStatusFilter('pending')}
          >
            ⏳ Chờ duyệt
            <span
              className={styles.tabBadge}
              style={{
                backgroundColor: 'var(--color-warning-weak)',
                color: 'var(--color-warning)',
                fontWeight: 700,
              }}
            >
              {stats.pending}
            </span>
          </button>
          <button
            type="button"
            className={`${styles.tab} ${query.status === 'approved' ? styles.tabActive : ''}`}
            onClick={() => setStatusFilter('approved')}
          >
            ✓ Đã duyệt
            <span className={styles.tabBadge}>{stats.approved}</span>
          </button>
          <button
            type="button"
            className={`${styles.tab} ${query.status === 'returned' ? styles.tabActive : ''}`}
            onClick={() => setStatusFilter('returned')}
          >
            ↩ Yêu cầu sửa
            <span className={styles.tabBadge}>{stats.returned}</span>
          </button>
        </div>

        <div className={styles.searchArea}>
          <input
            className={styles.searchInput}
            placeholder="Tìm theo khách sạn, mã hồ sơ, nhân viên..."
            value={query.search ?? ''}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className={styles.tableCard}>
        <DataTable<PriceApprovalSummary>
          columns={columns}
          rows={data?.items ?? []}
          loading={loading}
          emptyMessage="Không tìm thấy bảng giá nào phù hợp với bộ lọc hiện tại"
          rowKey={(r) => r.id}
        />
      </div>
    </div>
  );
}
