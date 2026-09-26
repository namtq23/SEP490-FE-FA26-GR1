import { useState } from 'react';
import { Button, Badge, DataTable } from '@/components';
import type { Column } from '@/components';
import { usePriceRules } from '../../hooks/usePriceRules';
import { usePriceExceptions } from '../../hooks/usePriceExceptions';
import { RuleStats } from '../../components/RuleStats';
import { RuleFormModal } from '../../components/RuleFormModal';
import { ExceptionFormModal } from '../../components/ExceptionFormModal';
import { RuleDetailModal } from '../../components/RuleDetailModal';
import { MarkupAnalysisDashboard } from '../../components/MarkupAnalysisDashboard';
import { RuleDefinitionGuide } from '../../components/RuleDefinitionGuide';
import { PricingSimulator } from '../../components/PricingSimulator';
import type {
  PriceRule,
  PriceException,
  CreatePriceRuleInput,
  CreatePriceExceptionInput,
} from '../../services/rule.types';
import { ROOM_CATEGORY_LABELS } from '../../services/rule.types';
import { ruleService } from '../../services/rule.service';
import styles from './RuleListPage.module.css';

export function RuleListPage() {
  const [activeTab, setActiveTab] = useState<'rules' | 'exceptions' | 'markup' | 'simulator'>('rules');

  const {
    data: rulesData,
    loading: rulesLoading,
    query: rulesQuery,
    setQuery: setRulesQuery,
    reload: reloadRules,
    toggleStatus: toggleRuleStatus,
    removeRule,
  } = usePriceRules();

  const {
    data: exceptionsData,
    loading: exceptionsLoading,
    query: exceptionsQuery,
    setQuery: setExceptionsQuery,
    reload: reloadExceptions,
    toggleStatus: toggleExceptionStatus,
    approveException,
    rejectException,
    removeException,
  } = usePriceExceptions();

  const [openRuleModal, setOpenRuleModal] = useState(false);
  const [openExceptionModal, setOpenExceptionModal] = useState(false);
  const [selectedRuleDetail, setSelectedRuleDetail] = useState<PriceRule | null>(null);

  // Thống kê KPI
  const activeRulesCount = rulesData?.items.filter((r) => r.status === 'active').length ?? 0;
  const activeExceptionsCount = exceptionsData?.items.filter((e) => e.status === 'active').length ?? 0;
  const expiringExceptionsCount = exceptionsData?.items.filter((e) => e.status === 'active' && e.validTo.includes('2026-08')).length ?? 0;
  const customPartnersCount = new Set(exceptionsData?.items.map((e) => e.partnerName)).size;

  const handleSaveRule = async (input: CreatePriceRuleInput) => {
    try {
      await ruleService.createRule(input);
      setOpenRuleModal(false);
      reloadRules();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi lưu quy tắc giá');
    }
  };

  const handleSaveException = async (input: CreatePriceExceptionInput) => {
    try {
      await ruleService.createException(input);
      setOpenExceptionModal(false);
      reloadExceptions();
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Lỗi khi lưu ngoại lệ giá');
    }
  };

  const getRuleCategoryBadge = (category: PriceRule['category']) => {
    switch (category) {
      case 'surcharge':
        return <Badge variant="warning">Phụ thu</Badge>;
      case 'discount':
        return <Badge variant="success">Chiết khấu</Badge>;
      case 'foc':
        return <Badge variant="info">FOC Tour Leader</Badge>;
      case 'markup':
        return <Badge variant="primary">Markup</Badge>;
      case 'min_stay':
        return <Badge variant="danger">Đêm tối thiểu</Badge>;
      default:
        return <Badge>{category}</Badge>;
    }
  };

  const getExceptionTypeBadge = (type: PriceException['type']) => {
    switch (type) {
      case 'markup_override':
        return <Badge variant="primary">Biệt lệ Markup</Badge>;
      case 'special_discount':
        return <Badge variant="success">Chiết khấu Early-Bird</Badge>;
      case 'special_surcharge':
        return <Badge variant="danger">Phụ thu sự kiện</Badge>;
      case 'exclusive_offer':
        return <Badge variant="primary">Allotment VIP</Badge>;
      case 'mandatory_min_stay':
        return <Badge variant="warning">Bypass Min Stay</Badge>;
      default:
        return <Badge>{type}</Badge>;
    }
  };

  const ruleColumns: Column<PriceRule>[] = [
    {
      key: 'code',
      header: 'Mã quy tắc',
      width: '170px',
      render: (row) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary)' }}>
          {row.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Tên quy tắc & Mô tả',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{row.name}</div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)', marginTop: 2 }}>
            {row.description}
          </div>
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Phân loại',
      width: '130px',
      render: (row) => getRuleCategoryBadge(row.category),
    },
    {
      key: 'scopeDescription',
      header: 'Phạm vi áp dụng (Scope)',
      width: '270px',
      render: (row) => (
        <div className={styles.scopeContainer}>
          <div className={styles.scopeBadges}>
            {row.applicableStarRatings?.map((s) => (
              <span key={s} className={styles.tagStar}>
                {s}★
              </span>
            ))}
            {row.applicableRoomCategories && row.applicableRoomCategories.length > 0 && (
              row.applicableRoomCategories.map((rc) => (
                <span key={rc} className={styles.tagRoom}>
                  🛏️ {ROOM_CATEGORY_LABELS[rc] || rc}
                </span>
              ))
            )}
            {row.applicableMarketSegments?.slice(0, 2).map((seg) => (
              <span key={seg} className={styles.tagSegment}>
                {seg.split(' ')[0]}
              </span>
            ))}
            {row.applicableSeasons?.slice(0, 1).map((sn) => (
              <span key={sn} className={styles.tagSeason}>
                {sn.replace('Mùa ', '')}
              </span>
            ))}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-ink-soft)', lineHeight: 1.3 }}>
            {row.scopeDescription}
          </span>
        </div>
      ),
    },
    {
      key: 'value',
      header: 'Mức điều chỉnh & Công thức',
      width: '260px',
      render: (row) => (
        <div className={styles.formulaBox}>
          <strong style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-mono)' }}>
            {row.adjustment ? row.adjustment.description : `${row.value} ${row.unit}`}
          </strong>
          {row.adjustment?.mathEquation && (
            <span className={styles.tagMath}>
              📐 {row.adjustment.mathEquation}
            </span>
          )}
          {row.condition ? (
            <span className={styles.condBadge}>
              ⚙️ {row.condition.description}
            </span>
          ) : (
            <span style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
              Áp dụng: {row.formulaType}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '120px',
      render: (row) => (
        <button
          type="button"
          className={`${styles.toggleBtn} ${
            row.status === 'active' ? styles.toggleActive : styles.toggleInactive
          }`}
          onClick={() => toggleRuleStatus(row.id)}
          title="Bấm để bật/tắt kích hoạt quy tắc"
        >
          {row.status === 'active' ? '● Đang bật' : '○ Đang tắt'}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '140px',
      align: 'right',
      render: (row) => (
        <div style={{ display: 'flex', gap: 'var(--space-1)', justifyContent: 'flex-end' }}>
          <button
            type="button"
            className={styles.btnAction}
            onClick={() => setSelectedRuleDetail(row)}
            title="Xem chi tiết ví dụ tính toán"
          >
            Chi tiết
          </button>
          <button
            type="button"
            className={`${styles.btnAction} ${styles.btnActionDanger}`}
            onClick={() => removeRule(row.id)}
            title="Xoá quy tắc này"
          >
            Xoá
          </button>
        </div>
      ),
    },
  ];

  const exceptionColumns: Column<PriceException>[] = [
    {
      key: 'code',
      header: 'Mã & Báo giá Tour',
      width: '200px',
      render: (row) => (
        <div>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary)' }}>
            {row.code}
          </span>
          {row.quoteCode && (
            <div style={{ fontSize: '11px', fontWeight: 600, color: '#1d4ed8', marginTop: 2 }}>
              📄 {row.quoteCode}
            </div>
          )}
          {row.tourName && (
            <div style={{ fontSize: '11px', color: 'var(--color-ink-soft)', marginTop: 2 }}>
              {row.tourName}
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'partnerName',
      header: 'Khách sạn & Seller đề xuất',
      width: '190px',
      render: (row) => (
        <div>
          <strong style={{ color: 'var(--color-ink)' }}>{row.partnerName}</strong>
          {row.sellerName && (
            <div style={{ fontSize: '11px', color: '#047857', fontWeight: 600, marginTop: 2 }}>
              👤 {row.sellerName}
            </div>
          )}
          {row.seasonName && (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>{row.seasonName}</div>
          )}
        </div>
      ),
    },
    {
      key: 'scope',
      header: 'Phạm vi & Hạng phòng',
      width: '200px',
      render: (row) => (
        <div className={styles.scopeContainer}>
          <div className={styles.scopeBadges}>
            {row.applicableStarRatings?.map((s) => (
              <span key={s} className={styles.tagStar}>
                {s}★
              </span>
            ))}
            {row.applicableRoomCategories && row.applicableRoomCategories.length > 0 && (
              row.applicableRoomCategories.map((rc) => (
                <span key={rc} className={styles.tagRoom}>
                  🛏️ {ROOM_CATEGORY_LABELS[rc] || rc}
                </span>
              ))
            )}
            {row.applicableMarketSegments?.slice(0, 1).map((seg) => (
              <span key={seg} className={styles.tagSegment}>
                {seg.split(' ')[0]}
              </span>
            ))}
          </div>
          <span style={{ fontSize: '11px', color: 'var(--color-ink-soft)', lineHeight: 1.3 }}>
            {row.applicableMarketSegments?.join(', ') || 'Tất cả phân khúc'}
          </span>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Loại biệt lệ',
      width: '140px',
      render: (row) => getExceptionTypeBadge(row.type),
    },
    {
      key: 'adjustment',
      header: 'Quy tắc vi phạm & Đề xuất điều chỉnh',
      width: '280px',
      render: (row) => (
        <div className={styles.formulaBox}>
          {row.violatedRuleName && (
            <div style={{ fontSize: '11px', color: '#dc2626', fontWeight: 600 }}>
              ⚠️ {row.violatedRuleName}
            </div>
          )}
          <strong style={{ color: 'var(--color-accent)', fontFamily: 'var(--font-mono)' }}>
            {row.requestedAdjustment || (row.adjustmentDetail ? row.adjustmentDetail.description : row.adjustment)}
          </strong>
          {row.reason && (
            <span style={{ fontSize: '11px', color: 'var(--color-ink-soft)', fontStyle: 'italic', marginTop: 2 }}>
              Lý do: {row.reason}
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Phê duyệt & Quyết định',
      width: '160px',
      render: (row) => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          {row.status === 'pending_approval' ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <Badge variant="warning">⏳ Chờ duyệt</Badge>
              <div style={{ display: 'flex', gap: 4 }}>
                <button
                  type="button"
                  className={styles.btnApprove}
                  onClick={() => approveException(row.id)}
                  title="Duyệt yêu cầu ngoại lệ này"
                >
                  ✓ Duyệt
                </button>
                <button
                  type="button"
                  className={styles.btnReject}
                  onClick={() => rejectException(row.id)}
                  title="Từ chối yêu cầu này"
                >
                  ✕ Từ chối
                </button>
              </div>
            </div>
          ) : row.status === 'rejected' ? (
            <div>
              <Badge variant="danger">✕ Bị từ chối</Badge>
              <div style={{ fontSize: '10px', color: 'var(--color-muted)', marginTop: 2 }}>
                Không áp dụng
              </div>
            </div>
          ) : (
            <div>
              <Badge variant="success">✓ Đã phê duyệt</Badge>
              <div style={{ fontSize: '10px', color: 'var(--color-ink-soft)', marginTop: 2 }}>
                Bởi: {row.approvedBy?.name}
              </div>
            </div>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '90px',
      align: 'right',
      render: (row) => (
        <button
          type="button"
          className={`${styles.btnAction} ${styles.btnActionDanger}`}
          onClick={() => removeException(row.id)}
          title="Xoá ngoại lệ này"
        >
          Xoá
        </button>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={styles.titleArea}>
          <h1 className={styles.title}>
            <span>⚖️</span>
            <span>Quy tắc Định giá & Ngoại lệ (Price Rules & Exceptions)</span>
          </h1>
          <p className={styles.subtitle}>
            Dành cho <strong>Manager Lưu trú</strong> thiết lập các công thức chuẩn tự động hóa tính giá tour (Phụ thu, FOC HDV, Markup) và phê duyệt các yêu cầu biệt lệ báo giá (Quotation Overrides) từ nhân viên kinh doanh.
          </p>
        </div>

        <div>
          {activeTab === 'rules' && (
            <Button variant="primary" onClick={() => setOpenRuleModal(true)}>
              + Thêm quy tắc giá mới
            </Button>
          )}
          {activeTab === 'exceptions' && (
            <Button variant="primary" onClick={() => setOpenExceptionModal(true)}>
              + Thêm ngoại lệ mới
            </Button>
          )}
        </div>
      </header>

      <RuleStats
        activeRulesCount={activeRulesCount}
        activeExceptionsCount={activeExceptionsCount}
        expiringExceptionsCount={expiringExceptionsCount}
        customPartnersCount={customPartnersCount}
      />

      <div className={styles.mainCard}>
        <div className={styles.tabBar}>
          <div className={styles.tabs}>
            <button
              type="button"
              className={`${styles.tab} ${activeTab === 'rules' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('rules')}
            >
              <span>⚙️ Quy tắc giá chuẩn (Price Rules)</span>
              <span className={styles.tabCount}>{rulesData?.total ?? 0}</span>
            </button>

            <button
              type="button"
              className={`${styles.tab} ${activeTab === 'exceptions' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('exceptions')}
            >
              <span>⭐ Ngoại lệ &amp; Phê duyệt Báo giá (Overrides)</span>
              <span className={styles.tabCount}>{exceptionsData?.total ?? 0}</span>
            </button>

            <button
              type="button"
              className={`${styles.tab} ${activeTab === 'markup' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('markup')}
            >
              <span>📊 Chính sách Markup lợi nhuận</span>
            </button>

            <button
              type="button"
              className={`${styles.tab} ${activeTab === 'simulator' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('simulator')}
            >
              <span>🧪 Giả lập Động cơ Định giá (Simulator)</span>
            </button>
          </div>

          <div className={styles.filterControls}>
            {activeTab === 'rules' && (
              <>
                <input
                  className={styles.searchInput}
                  placeholder="Tìm theo tên quy tắc, mã, phạm vi..."
                  value={rulesQuery.search ?? ''}
                  onChange={(e) => setRulesQuery((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
                />
                <select
                  className={styles.select}
                  value={rulesQuery.category ?? 'all'}
                  onChange={(e) => setRulesQuery((prev) => ({ ...prev, category: e.target.value, page: 1 }))}
                >
                  <option value="all">Tất cả phân loại</option>
                  <option value="surcharge">Phụ thu cuối tuần</option>
                  <option value="discount">Chiết khấu</option>
                  <option value="foc">Chính sách FOC</option>
                  <option value="markup">Markup</option>
                  <option value="min_stay">Đêm tối thiểu</option>
                </select>
              </>
            )}

            {activeTab === 'exceptions' && (
              <>
                <input
                  className={styles.searchInput}
                  placeholder="Tìm theo báo giá, khách sạn, mã biệt lệ..."
                  value={exceptionsQuery.search ?? ''}
                  onChange={(e) => setExceptionsQuery((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
                />
                <select
                  className={styles.select}
                  value={exceptionsQuery.status ?? 'all'}
                  onChange={(e) => setExceptionsQuery((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="active">Đã phê duyệt (Hiệu lực)</option>
                  <option value="pending_approval">Chờ phê duyệt</option>
                  <option value="rejected">Bị từ chối</option>
                  <option value="expired">Đã hết hạn</option>
                </select>
              </>
            )}
          </div>
        </div>

        {activeTab === 'rules' && (
          <DataTable<PriceRule>
            columns={ruleColumns}
            rows={rulesData?.items ?? []}
            loading={rulesLoading}
            emptyMessage="Chưa có quy tắc định giá nào phù hợp"
            rowKey={(r) => r.id}
          />
        )}

        {activeTab === 'exceptions' && (
          <DataTable<PriceException>
            columns={exceptionColumns}
            rows={exceptionsData?.items ?? []}
            loading={exceptionsLoading}
            emptyMessage="Chưa có ngoại lệ giá nào phù hợp"
            rowKey={(e) => e.id}
          />
        )}

        {activeTab === 'markup' && (
          <MarkupAnalysisDashboard />
        )}

        {activeTab === 'simulator' && (
          <PricingSimulator />
        )}
      </div>

      {/* Bảng Quy Chuẩn Định Nghĩa Mức Điều Chỉnh & Điều Kiện Định Giá */}
      {activeTab !== 'markup' && activeTab !== 'simulator' && <RuleDefinitionGuide />}

      {openRuleModal && (
        <RuleFormModal
          onClose={() => setOpenRuleModal(false)}
          onSaved={handleSaveRule}
        />
      )}

      {openExceptionModal && (
        <ExceptionFormModal
          onClose={() => setOpenExceptionModal(false)}
          onSaved={handleSaveException}
        />
      )}

      {selectedRuleDetail && (
        <RuleDetailModal
          rule={selectedRuleDetail}
          onClose={() => setSelectedRuleDetail(null)}
        />
      )}
    </div>
  );
}
