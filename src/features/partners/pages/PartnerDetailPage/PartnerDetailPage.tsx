import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Badge, Spinner, Modal } from '@/components';
import { usePartnerDetail } from '../../hooks/usePartnerDetail';
import type {
  ServiceItem,
  CreatePartnerInput,
  UpdatePartnerInput,
  CreateServiceItemInput,
  UpdateServiceItemInput,
  PartnerType,
  PartnerTier,
} from '../../services/partner.types';
import { PartnerFormModal, PartnerServiceItemModal } from '../../components';
import styles from './PartnerDetailPage.module.css';

const SERVICE_TYPE_MAP: Record<PartnerType, { label: string; icon: string; badgeVariant: 'primary' | 'info' | 'warning' | 'default' | 'success' }> = {
  restaurant: { label: 'Nhà hàng & F&B', icon: '🍽️', badgeVariant: 'warning' },
  transport: { label: 'Vận chuyển & Xe', icon: '🚌', badgeVariant: 'info' },
  attraction: { label: 'Cảnh điểm & Vé', icon: '🎟️', badgeVariant: 'primary' },
  hotel: { label: 'Khách sạn liên kết', icon: '🏨', badgeVariant: 'default' },
  guide: { label: 'Hướng dẫn viên', icon: '🚩', badgeVariant: 'success' },
  other: { label: 'Dịch vụ khác', icon: '📦', badgeVariant: 'default' },
};

const TIER_MAP: Record<PartnerTier, { label: string; badgeVariant: 'warning' | 'primary' | 'default' | 'info' }> = {
  strategic: { label: '⭐ Chiến lược (Tier 1)', badgeVariant: 'warning' },
  preferred: { label: '🔷 Ưu tiên (Tier 2)', badgeVariant: 'primary' },
  standard: { label: '🔹 Tiêu chuẩn (Tier 3)', badgeVariant: 'default' },
  potential: { label: '🌱 Tiềm năng', badgeVariant: 'info' },
};

const PAYMENT_TERMS_MAP: Record<string, string> = {
  credit_30d: 'Công nợ 30 ngày (Định kỳ tháng)',
  credit_15d: 'Công nợ 15 ngày (2 đợt/tháng)',
  credit_7d: 'Công nợ 7 ngày sau tour',
  prepaid: 'Thanh toán trước / Ký quỹ',
  monthly: 'Gối đầu cuối tháng',
};

export function PartnerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    partner,
    loading,
    error,
    updatePartner,
    createServiceItem,
    updateServiceItem,
    deleteServiceItem,
    toggleServiceItemStatus,
  } = usePartnerDetail(id);

  const [activeTab, setActiveTab] = useState<'services' | 'contract' | 'history'>('services');
  const [showEditPartnerModal, setShowEditPartnerModal] = useState(false);
  const [showServiceModal, setShowServiceModal] = useState(false);
  const [editingService, setEditingService] = useState<ServiceItem | null>(null);
  const [deletingServiceId, setDeletingServiceId] = useState<string | null>(null);
  const [serviceSearch, setServiceSearch] = useState('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <Spinner text="Đang tải thông tin chi tiết đối tác..." />
      </div>
    );
  }

  if (error || !partner) {
    return (
      <div className={styles.page}>
        <button type="button" className={styles.backBtn} onClick={() => navigate('/partners')}>
          ← Quay lại danh sách đối tác
        </button>
        <div style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
          <p style={{ color: 'var(--color-danger)', fontSize: 'var(--text-lg)', fontWeight: 600 }}>
            {error || 'Không tìm thấy đối tác'}
          </p>
          <Button variant="secondary" onClick={() => navigate('/partners')}>
            Về danh sách
          </Button>
        </div>
      </div>
    );
  }

  const handleCreateService = async (input: CreateServiceItemInput | UpdateServiceItemInput) => {
    await createServiceItem(input as CreateServiceItemInput);
    showToast(`Đã thêm dịch vụ "${input.name}"`);
  };

  const handleUpdateService = async (input: CreateServiceItemInput | UpdateServiceItemInput) => {
    await updateServiceItem(input as UpdateServiceItemInput);
    showToast(`Đã cập nhật dịch vụ "${input.name}"`);
  };

  const handleDeleteService = async () => {
    if (!deletingServiceId) return;
    try {
      await deleteServiceItem(deletingServiceId);
      showToast('Đã xóa dịch vụ thành công');
    } catch {
      showToast('Có lỗi khi xóa dịch vụ');
    } finally {
      setDeletingServiceId(null);
    }
  };

  const handleToggleServiceStatus = async (serviceId: string, currentStatus: boolean, sName: string) => {
    try {
      await toggleServiceItemStatus(serviceId);
      showToast(`Đã ${!currentStatus ? 'mở bán' : 'tạm dừng'} dịch vụ "${sName}"`);
    } catch {
      showToast('Có lỗi khi thay đổi trạng thái');
    }
  };

  const handleUpdatePartnerInfo = async (input: CreatePartnerInput | UpdatePartnerInput) => {
    await updatePartner(input as UpdatePartnerInput);
    showToast(`Đã cập nhật thông tin đối tác "${input.name}"`);
  };

  const typeInfo = SERVICE_TYPE_MAP[partner.serviceType] ?? SERVICE_TYPE_MAP.other;
  const tierInfo = TIER_MAP[partner.tier] ?? TIER_MAP.standard;

  const filteredServices = (partner.services ?? []).filter((s) => {
    if (!serviceSearch.trim()) return true;
    const q = serviceSearch.toLowerCase().trim();
    return (
      s.name.toLowerCase().includes(q) ||
      s.code.toLowerCase().includes(q) ||
      s.category.toLowerCase().includes(q) ||
      (s.description && s.description.toLowerCase().includes(q))
    );
  });

  return (
    <div className={styles.page}>
      {/* Top bar back link */}
      <div className={styles.topBar}>
        <button type="button" className={styles.backBtn} onClick={() => navigate('/partners')}>
          ← Quay lại danh sách đối tác
        </button>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
          Mã đối tác hệ thống: <strong>{partner.code}</strong>
        </span>
      </div>

      {/* Main Header Card */}
      <div className={styles.headerCard}>
        <div className={styles.headerMain}>
          <div className={styles.titleArea}>
            <div className={styles.titleRow}>
              <h1 className={styles.partnerName}>{partner.name}</h1>
              <Badge variant={typeInfo.badgeVariant}>
                {typeInfo.icon} {typeInfo.label}
              </Badge>
              <Badge variant={tierInfo.badgeVariant}>{tierInfo.label}</Badge>
              <span className={styles.ratingBadge}>⭐ {partner.rating.toFixed(1)} / 5.0</span>
            </div>

            <div className={styles.metaRow}>
              <span>📍 {partner.address}</span>
              <span>•</span>
              <span>👤 {partner.contactPerson}</span>
              <span>•</span>
              <span>📞 {partner.contactPhone}</span>
              {partner.contactEmail && (
                <>
                  <span>•</span>
                  <span>✉️ {partner.contactEmail}</span>
                </>
              )}
              {partner.taxCode && (
                <>
                  <span>•</span>
                  <span>MST: {partner.taxCode}</span>
                </>
              )}
            </div>

            <p className={styles.descriptionText}>{partner.description}</p>
          </div>

          <div className={styles.headerActions}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setShowEditPartnerModal(true)}
            >
              ✏️ Sửa đối tác
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowServiceModal(true)}
            >
              ➕ Thêm dịch vụ
            </Button>
          </div>
        </div>

        {/* Quick commercial metrics bar */}
        <div className={styles.quickStatsRow}>
          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Hợp đồng đại lý</span>
            <span className={styles.quickStatVal}>{partner.contractCode}</span>
            <span className={styles.quickStatSub}>
              Hiệu lực: {partner.contractValidFrom} ~ {partner.contractValidTo}
            </span>
          </div>

          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Điều khoản công nợ</span>
            <span className={styles.quickStatVal}>
              {PAYMENT_TERMS_MAP[partner.paymentTerms] || partner.paymentTerms}
            </span>
            <span className={styles.quickStatSub}>Định kỳ thanh toán đối soát</span>
          </div>

          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Chiết khấu đại lý</span>
            <span className={styles.quickStatVal} style={{ color: 'var(--color-primary)' }}>
              {partner.commissionPercent}% Net
            </span>
            <span className={styles.quickStatSub}>Áp dụng trên giá công bố</span>
          </div>

          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Hạn mức tín dụng</span>
            <span className={styles.quickStatVal}>
              {partner.creditLimit.toLocaleString('vi-VN')} VND
            </span>
            <span className={styles.quickStatSub}>Công nợ gối đầu tối đa</span>
          </div>

          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Danh mục dịch vụ</span>
            <span className={styles.quickStatVal} style={{ color: 'var(--color-success)' }}>
              {partner.services?.length ?? 0} dịch vụ
            </span>
            <span className={styles.quickStatSub}>Đang mở bán trong hệ thống</span>
          </div>
        </div>
      </div>

      {/* Tabs navigation */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'services' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('services')}
        >
          📋 Danh mục Dịch vụ & Đơn giá Net
          <span className={styles.tabBadge}>{partner.services?.length ?? 0}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'contract' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('contract')}
        >
          📑 Hợp đồng & Chính sách thanh toán
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'history' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('history')}
        >
          📊 Lịch sử phục vụ & Đánh giá
          <span className={styles.tabBadge}>{partner.history?.length ?? 0}</span>
        </button>
      </div>

      {/* TAB 1: Services Catalog */}
      {activeTab === 'services' && (
        <div className={styles.tabContent}>
          <div className={styles.serviceToolbar}>
            <div className={styles.serviceSearchWrap}>
              <input
                type="text"
                className={styles.serviceSearchInput}
                placeholder="🔍 Tìm trong danh mục dịch vụ của đối tác..."
                value={serviceSearch}
                onChange={(e) => setServiceSearch(e.target.value)}
              />
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowServiceModal(true)}
            >
              + Thêm dịch vụ / Đơn giá
            </Button>
          </div>

          {filteredServices.length === 0 ? (
            <div className={styles.emptyServicesBox}>
              <p>Chưa có dịch vụ nào phù hợp hoặc chưa cấu hình dịch vụ.</p>
              <Button variant="secondary" size="sm" onClick={() => setShowServiceModal(true)}>
                + Thêm dịch vụ đầu tiên
              </Button>
            </div>
          ) : (
            <div className={styles.servicesGrid}>
              {filteredServices.map((srv) => {
                const markup = srv.publicPrice - srv.netPrice;
                const discountPct =
                  srv.publicPrice > 0 && srv.netPrice <= srv.publicPrice
                    ? Math.round((markup / srv.publicPrice) * 100)
                    : 0;

                return (
                  <div
                    key={srv.id}
                    className={`${styles.serviceCard} ${!srv.isActive ? styles.serviceCardInactive : ''}`}
                  >
                    <div className={styles.serviceCardHeader}>
                      <div>
                        <span className={styles.serviceCode}>{srv.code}</span>
                        <h3 className={styles.serviceTitle}>{srv.name}</h3>
                        <span className={styles.categoryBadge}>{srv.category}</span>
                      </div>
                      <button
                        type="button"
                        className={styles.statusToggleBtn}
                        onClick={() => handleToggleServiceStatus(String(srv.id), srv.isActive, srv.name)}
                        title="Bật / Tắt trạng thái cung ứng"
                      >
                        <Badge variant={srv.isActive ? 'success' : 'default'}>
                          {srv.isActive ? '● Đang phục vụ' : '○ Tạm dừng'}
                        </Badge>
                      </button>
                    </div>

                    <div className={styles.priceHighlightBox}>
                      <div className={styles.priceRow}>
                        <span className={styles.priceLabel}>Giá đại lý (Net):</span>
                        <strong className={styles.netPriceVal}>
                          {srv.netPrice.toLocaleString('vi-VN')} VND
                        </strong>
                        <span className={styles.unitText}>/ {srv.unit}</span>
                      </div>
                      <div className={styles.priceSubRow}>
                        <span>Giá công bố: {srv.publicPrice.toLocaleString('vi-VN')} VND</span>
                        <span className={styles.marginTag}>
                          Tiết kiệm {markup.toLocaleString('vi-VN')} đ (-{discountPct}%)
                        </span>
                      </div>
                    </div>

                    <div className={styles.serviceSpecs}>
                      {srv.minPax && (
                        <div className={styles.specItem}>
                          <span className={styles.specLabel}>Đoàn tối thiểu:</span>
                          <span className={styles.specVal}>{srv.minPax} pax</span>
                        </div>
                      )}
                      {srv.focPolicy && (
                        <div className={styles.specItem}>
                          <span className={styles.specLabel}>Chính sách FOC:</span>
                          <span className={styles.specVal} style={{ color: 'var(--color-primary)' }}>
                            {srv.focPolicy}
                          </span>
                        </div>
                      )}
                    </div>

                    {srv.description && (
                      <p className={styles.serviceDesc}>{srv.description}</p>
                    )}

                    <div className={styles.serviceCardFooter}>
                      <span className={styles.unitPill}>ĐVT: {srv.unit}</span>
                      <div className={styles.serviceActions}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setEditingService(srv)}
                        >
                          Sửa
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          style={{ color: 'var(--color-danger)' }}
                          onClick={() => setDeletingServiceId(String(srv.id))}
                        >
                          Xóa
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Contract & Terms */}
      {activeTab === 'contract' && (
        <div className={styles.tabContent}>
          <div className={styles.policiesGrid}>
            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>📑 Hợp đồng nguyên tắc & Hiệu lực</h3>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Mã số hợp đồng</span>
                <span className={styles.policyVal}>{partner.contract?.contractCode || partner.contractCode}</span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Ngày ký kết</span>
                <span className={styles.policyVal}>{partner.contract?.signedDate || partner.contractValidFrom}</span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Thời hạn hợp đồng</span>
                <span className={styles.policyVal}>
                  {partner.contract?.validFrom || partner.contractValidFrom} ~{' '}
                  {partner.contract?.validTo || partner.contractValidTo}
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Tình trạng hiệu lực</span>
                <span className={styles.policyVal}>
                  <Badge variant={partner.contractStatus === 'active' ? 'success' : 'danger'}>
                    {partner.contractStatus === 'active' ? 'Đang hiệu lực' : 'Cần tái ký'}
                  </Badge>
                </span>
              </div>
            </div>

            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>💳 Điều khoản công nợ & Quyết toán</h3>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Hình thức thanh toán</span>
                <span className={styles.policyVal}>
                  {PAYMENT_TERMS_MAP[partner.paymentTerms] || partner.paymentTerms}
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Hạn mức công nợ tối đa</span>
                <span className={styles.policyVal}>
                  {partner.creditLimit.toLocaleString('vi-VN')} VND
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Tỷ lệ chiết khấu đại lý</span>
                <span className={styles.policyVal}>{partner.commissionPercent}% trên giá niêm yết</span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Yêu cầu đặt cọc</span>
                <span className={styles.policyVal}>
                  {partner.contract?.depositRequirement || 'Theo hợp đồng thỏa thuận'}
                </span>
              </div>
            </div>

            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>⚠️ Chính sách phạt hủy & Bồi hoàn</h3>
              <p className={styles.policyText}>
                {partner.contract?.cancellationPolicy ||
                  'Báo hủy trước 24h miễn phí; hủy trong ngày tính 50% tiền dịch vụ theo thỏa thuận.'}
              </p>
              <div style={{ marginTop: 'var(--space-2)' }}>
                <span className={styles.policyKey}>Tóm tắt điều khoản:</span>
                <p className={styles.policyText} style={{ marginTop: '4px' }}>
                  {partner.contract?.termsSummary || 'Thực hiện thanh toán theo chứng từ xuất kho và biên bản bàn giao.'}
                </p>
              </div>
            </div>

            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>📎 Tài liệu đính kèm & Tài khoản</h3>
              <div className={styles.pdfCard}>
                <span className={styles.pdfIcon}>📄</span>
                <div className={styles.pdfDetails}>
                  <span className={styles.pdfName}>
                    {partner.contract?.fileName || `HopDong_${partner.code}.pdf`}
                  </span>
                  <span className={styles.pdfSize}>
                    {partner.contract?.fileSize || '2.5 MB'} • PDF Hợp đồng đóng dấu số
                  </span>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => showToast('Đang tải văn bản hợp đồng số hóa...')}
                >
                  Tải về
                </Button>
              </div>

              <div style={{ marginTop: 'var(--space-3)' }}>
                <span className={styles.policyKey}>Tài khoản thanh toán:</span>
                <div className={styles.policyVal} style={{ marginTop: '4px' }}>
                  🏦 {partner.bankName || 'Vietcombank'} — STK: {partner.bankAccount || 'Đang cập nhật'}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: History & Quality */}
      {activeTab === 'history' && (
        <div className={styles.tabContent}>
          <div className={styles.historyList}>
            {(!partner.history || partner.history.length === 0) ? (
              <div className={styles.emptyServicesBox}>
                <p>Chưa có dữ liệu nhật ký các tour đã sử dụng dịch vụ của đối tác này.</p>
              </div>
            ) : (
              partner.history.map((h) => (
                <div key={h.id} className={styles.historyCard}>
                  <div className={styles.historyHeader}>
                    <div>
                      <span className={styles.historyTourCode}>{h.tourCode}</span>
                      <h4 className={styles.historyTourTitle}>{h.tourName}</h4>
                      <span className={styles.historyDate}>Khởi hành: {h.date}</span>
                    </div>
                    <div className={styles.historyRight}>
                      <span className={styles.historyRating}>⭐ {h.qualityRating} / 5.0</span>
                      <strong className={styles.historyAmount}>
                        {h.totalAmount.toLocaleString('vi-VN')} VND
                      </strong>
                      <span className={styles.historyPax}>{h.paxCount} khách</span>
                    </div>
                  </div>
                  {h.leaderFeedback && (
                    <div className={styles.feedbackBox}>
                      <span className={styles.feedbackLabel}>Nhận xét của Tour Leader:</span>
                      <p className={styles.feedbackText}>"{h.leaderFeedback}"</p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* Modal edit partner */}
      {showEditPartnerModal && (
        <PartnerFormModal
          initialData={partner}
          onClose={() => setShowEditPartnerModal(false)}
          onSubmit={handleUpdatePartnerInfo}
        />
      )}

      {/* Modal create/edit service item */}
      {(showServiceModal || editingService) && (
        <PartnerServiceItemModal
          partnerId={partner.id}
          partnerType={partner.serviceType}
          initialData={editingService ?? undefined}
          onClose={() => {
            setShowServiceModal(false);
            setEditingService(null);
          }}
          onSubmit={editingService ? handleUpdateService : handleCreateService}
        />
      )}

      {/* Confirm delete service modal */}
      {deletingServiceId && (
        <Modal
          title="Xác nhận xóa dịch vụ"
          onClose={() => setDeletingServiceId(null)}
          size="sm"
        >
          <div style={{ padding: 'var(--space-2) 0' }}>
            <p style={{ margin: '0 0 var(--space-4) 0', color: 'var(--color-ink)' }}>
              Bạn có chắc chắn muốn xóa dịch vụ này khỏi danh mục của đối tác? Hành động này không thể hoàn tác.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-2)' }}>
              <Button variant="secondary" onClick={() => setDeletingServiceId(null)}>
                Hủy bỏ
              </Button>
              <Button variant="danger" onClick={handleDeleteService}>
                Xác nhận xóa
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Toast notification */}
      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}
    </div>
  );
}
