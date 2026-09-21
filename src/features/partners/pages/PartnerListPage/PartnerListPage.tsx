import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, DataTable, Badge } from '@/components';
import type { Column } from '@/components';
import type {
  PartnerSummary,
  PartnerType,
  PartnerTier,
  ContractStatus,
  CreatePartnerInput,
  UpdatePartnerInput,
  CreateServiceItemInput,
  UpdateServiceItemInput,
} from '../../services/partner.types';
import { usePartners } from '../../hooks/usePartners';
import { partnerService } from '../../services/partner.service';
import {
  PartnerStats,
  PartnerFormModal,
  PartnerServiceItemModal,
} from '../../components';
import styles from './PartnerListPage.module.css';

const SERVICE_TYPE_MAP: Record<PartnerType, { label: string; icon: string; badgeVariant: 'primary' | 'info' | 'warning' | 'default' | 'success' }> = {
  restaurant: { label: 'Nhà hàng & F&B', icon: '🍽️', badgeVariant: 'warning' },
  transport: { label: 'Vận chuyển & Xe', icon: '🚌', badgeVariant: 'info' },
  attraction: { label: 'Cảnh điểm & Vé', icon: '🎟️', badgeVariant: 'primary' },
  hotel: { label: 'Khách sạn liên kết', icon: '🏨', badgeVariant: 'default' },
  guide: { label: 'Hướng dẫn viên', icon: '🚩', badgeVariant: 'success' },
  other: { label: 'Dịch vụ khác', icon: '📦', badgeVariant: 'default' },
};

const TIER_MAP: Record<PartnerTier, { label: string; badgeVariant: 'warning' | 'primary' | 'default' | 'info' }> = {
  strategic: { label: '⭐ Chiến lược', badgeVariant: 'warning' },
  preferred: { label: '🔷 Ưu tiên', badgeVariant: 'primary' },
  standard: { label: '🔹 Tiêu chuẩn', badgeVariant: 'default' },
  potential: { label: '🌱 Tiềm năng', badgeVariant: 'info' },
};

const PAYMENT_TERMS_MAP: Record<string, string> = {
  credit_30d: 'Công nợ 30 ngày',
  credit_15d: 'Công nợ 15 ngày',
  credit_7d: 'Công nợ 7 ngày',
  prepaid: 'Thanh toán trước',
  monthly: 'Gối đầu cuối tháng',
};

const DESTINATION_OPTIONS = [
  { value: 'all', label: 'Tất cả khu vực' },
  { value: 'Đà Nẵng', label: 'Đà Nẵng' },
  { value: 'Quảng Nam', label: 'Quảng Nam (Hội An)' },
  { value: 'Khánh Hòa', label: 'Khánh Hòa (Nha Trang)' },
  { value: 'Hà Nội', label: 'Hà Nội' },
  { value: 'Quảng Ninh', label: 'Quảng Ninh (Hạ Long)' },
  { value: 'Lào Cai', label: 'Lào Cai (Sa Pa)' },
  { value: 'Kiên Giang', label: 'Kiên Giang (Phú Quốc)' },
  { value: 'Thừa Thiên Huế', label: 'Huế' },
  { value: 'TP. Hồ Chí Minh', label: 'TP. Hồ Chí Minh' },
];

export function PartnerListPage() {
  const navigate = useNavigate();
  const {
    data,
    stats,
    loading,
    query,
    setSearch,
    setServiceType,
    setArea,
    setTier,
    setContractStatus,
    setStatus,
    setPage,
    resetFilters,
    togglePartnerStatus,
    createPartner,
    updatePartner,
    reload,
  } = usePartners();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPartner, setEditingPartner] = useState<PartnerSummary | null>(null);
  const [quickServicePartner, setQuickServicePartner] = useState<PartnerSummary | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleActive = async (id: string, currentStatus: boolean, name: string) => {
    try {
      await togglePartnerStatus(id);
      showToast(`Đã ${!currentStatus ? 'kích hoạt' : 'tạm dừng'} hợp tác với "${name}"`);
    } catch {
      showToast('Có lỗi khi thay đổi trạng thái đối tác');
    }
  };

  const handleCreatePartner = async (input: CreatePartnerInput | UpdatePartnerInput) => {
    await createPartner(input as CreatePartnerInput);
    showToast(`Đã thêm mới đối tác "${input.name}" thành công`);
  };

  const handleUpdatePartner = async (input: CreatePartnerInput | UpdatePartnerInput) => {
    await updatePartner(input as UpdatePartnerInput);
    showToast(`Đã cập nhật thông tin đối tác "${input.name}"`);
  };

  const handleQuickAddService = async (input: CreateServiceItemInput | UpdateServiceItemInput) => {
    await partnerService.createServiceItem(input as CreateServiceItemInput);
    reload();
    showToast(`Đã thêm dịch vụ "${input.name}" thành công`);
  };

  const columns: Column<PartnerSummary>[] = [
    {
      key: 'name',
      header: 'Đối tác & Loại hình',
      width: '28%',
      render: (row) => {
        const typeInfo = SERVICE_TYPE_MAP[row.serviceType] ?? SERVICE_TYPE_MAP.other;
        return (
          <div className={styles.partnerCell}>
            <div className={styles.partnerHeaderRow}>
              <span
                className={styles.partnerName}
                onClick={() => navigate(`/partners/${row.id}`)}
              >
                {row.name}
              </span>
              <span className={styles.ratingBadge} title={`Điểm đánh giá: ${row.rating}/5.0`}>
                ⭐ {row.rating.toFixed(1)}
              </span>
            </div>
            <div className={styles.partnerMeta}>
              <Badge variant={typeInfo.badgeVariant} className={styles.typeBadge}>
                {typeInfo.icon} {typeInfo.label}
              </Badge>
              <span className={styles.codeTag}>{row.code}</span>
            </div>
          </div>
        );
      },
    },
    {
      key: 'area',
      header: 'Khu vực & Địa chỉ',
      width: '18%',
      render: (row) => (
        <div className={styles.locationCell}>
          <span className={styles.areaTag}>📍 {row.area}</span>
          <span className={styles.addressSnippet} title={row.address}>
            {row.address}
          </span>
        </div>
      ),
    },
    {
      key: 'tier',
      header: 'Phân hạng & Chiết khấu',
      width: '14%',
      render: (row) => {
        const tierInfo = TIER_MAP[row.tier] ?? TIER_MAP.standard;
        return (
          <div className={styles.tierCell}>
            <span style={{ alignSelf: 'flex-start' }}>
              <Badge variant={tierInfo.badgeVariant}>{tierInfo.label}</Badge>
            </span>
            <span className={styles.commissionNote}>
              Chiết khấu: <strong>{row.commissionPercent}%</strong>
            </span>
          </div>
        );
      },
    },
    {
      key: 'totalServices',
      header: 'Dịch vụ / Đơn giá',
      width: '12%',
      align: 'center',
      render: (row) => (
        <div className={styles.servicesCountCell}>
          <span className={styles.serviceBadge}>
            📋 {row.totalServices} mục dịch vụ
          </span>
          <span className={styles.serviceActionHint} onClick={() => navigate(`/partners/${row.id}`)}>
            Xem bảng giá Net →
          </span>
        </div>
      ),
    },
    {
      key: 'contractCode',
      header: 'Hợp đồng & Công nợ',
      width: '16%',
      render: (row) => (
        <div className={styles.contractCell}>
          <span className={styles.contractCodeText}>{row.contractCode}</span>
          <span className={styles.paymentTermsTag}>
            {PAYMENT_TERMS_MAP[row.paymentTerms] || row.paymentTerms}
          </span>
          {row.contractStatus === 'expiring_soon' && (
            <span style={{ alignSelf: 'flex-start' }}>
              <Badge variant="danger">⚠️ Sắp hết hạn</Badge>
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Trạng thái',
      width: '10%',
      align: 'center',
      render: (row) => (
        <button
          type="button"
          className={styles.statusToggleBtn}
          title="Nhấp để thay đổi trạng thái hợp tác"
          onClick={() => handleToggleActive(String(row.id), row.isActive, row.name)}
        >
          <Badge variant={row.isActive ? 'success' : 'default'}>
            {row.isActive ? '● Đang hợp tác' : '○ Tạm dừng'}
          </Badge>
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '16%',
      align: 'right',
      render: (row) => (
        <div className={styles.actionCell}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/partners/${row.id}`)}
          >
            Chi tiết & Giá
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditingPartner(row)}
          >
            Sửa
          </Button>
          <Button
            variant="primary"
            size="sm"
            title="Thêm nhanh dịch vụ cho đối tác này"
            onClick={() => setQuickServicePartner(row)}
          >
            + Dịch vụ
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            <span>🤝</span> Quản lý Đối tác Dịch vụ (Partner Management)
          </h1>
          <p className={styles.subtitle}>
            Dành cho Manager kiểm soát danh mục nhà cung cấp dịch vụ du lịch (Nhà hàng, Xe, Cảnh điểm, HDV), hợp đồng đại lý và đơn giá cung ứng.
          </p>
        </div>
        <Button
          variant="primary"
          onClick={() => setShowCreateModal(true)}
          style={{ whiteSpace: 'nowrap' }}
        >
          + Thêm đối tác mới
        </Button>
      </header>

      {/* 6 KPI Cards */}
      <PartnerStats stats={stats} />

      {/* Multi-dimensional filter card */}
      <div className={styles.filterCard}>
        <div className={styles.filterTopRow}>
          <input
            type="text"
            className={styles.searchInput}
            placeholder="🔍 Tìm theo tên đối tác, mã, MST, hotline, người liên hệ..."
            value={query.search ?? ''}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div className={styles.filterControls}>
            <select
              className={styles.select}
              value={query.serviceType ?? 'all'}
              onChange={(e) => setServiceType(e.target.value as PartnerType | 'all')}
            >
              <option value="all">Tất cả loại dịch vụ</option>
              <option value="restaurant">🍽️ Nhà hàng & F&B</option>
              <option value="transport">🚌 Vận chuyển & Xe</option>
              <option value="attraction">🎟️ Cảnh điểm & Vé</option>
              <option value="hotel">🏨 Khách sạn liên kết</option>
              <option value="guide">🚩 Hướng dẫn viên</option>
              <option value="other">📦 Dịch vụ khác</option>
            </select>

            <select
              className={styles.select}
              value={query.area ?? 'all'}
              onChange={(e) => setArea(e.target.value)}
            >
              {DESTINATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              className={styles.select}
              value={query.tier ?? 'all'}
              onChange={(e) => setTier(e.target.value as PartnerTier | 'all')}
            >
              <option value="all">Tất cả phân hạng (Tier)</option>
              <option value="strategic">⭐ Chiến lược (Tier 1)</option>
              <option value="preferred">🔷 Ưu tiên (Tier 2)</option>
              <option value="standard">🔹 Tiêu chuẩn (Tier 3)</option>
              <option value="potential">🌱 Tiềm năng</option>
            </select>

            <select
              className={styles.select}
              value={query.contractStatus ?? 'all'}
              onChange={(e) => setContractStatus(e.target.value as ContractStatus | 'all')}
            >
              <option value="all">Tất cả tình trạng HĐ</option>
              <option value="active">Đang hiệu lực</option>
              <option value="expiring_soon">Sắp hết hạn</option>
              <option value="expired">Đã hết hạn</option>
            </select>

            <select
              className={styles.select}
              value={query.status ?? 'all'}
              onChange={(e) => setStatus(e.target.value as 'active' | 'inactive' | 'all')}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hợp tác</option>
              <option value="inactive">Tạm dừng</option>
            </select>

            <Button variant="secondary" size="sm" onClick={resetFilters}>
              Đặt lại
            </Button>
          </div>
        </div>
      </div>

      {/* Main DataTable */}
      <div className={styles.tableCard}>
        <DataTable<PartnerSummary>
          columns={columns}
          rows={data?.items || []}
          loading={loading}
          emptyMessage="Không tìm thấy đối tác nào phù hợp với điều kiện tìm kiếm."
        />

        {/* Pagination bar */}
        {data && data.total > 0 && (
          <div className={styles.pagination}>
            <span>
              Hiển thị <strong>{data.items.length}</strong> / <strong>{data.total}</strong> đối tác
            </span>
            <div className={styles.pageControls}>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={data.page <= 1}
                onClick={() => setPage(data.page - 1)}
              >
                ← Trước
              </button>
              <span>
                Trang {data.page} / {Math.ceil(data.total / data.pageSize) || 1}
              </span>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={data.page >= (Math.ceil(data.total / data.pageSize) || 1)}
                onClick={() => setPage(data.page + 1)}
              >
                Sau →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal create partner */}
      {showCreateModal && (
        <PartnerFormModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreatePartner}
        />
      )}

      {/* Modal edit partner */}
      {editingPartner && (
        <PartnerFormModal
          initialData={editingPartner}
          onClose={() => setEditingPartner(null)}
          onSubmit={handleUpdatePartner}
        />
      )}

      {/* Quick modal add service item */}
      {quickServicePartner && (
        <PartnerServiceItemModal
          partnerId={quickServicePartner.id}
          partnerType={quickServicePartner.serviceType}
          onClose={() => setQuickServicePartner(null)}
          onSubmit={handleQuickAddService}
        />
      )}

      {/* Toast notification */}
      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}
    </div>
  );
}
