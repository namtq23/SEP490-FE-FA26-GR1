import { useState } from 'react';
import { Button, Badge, DataTable } from '@/components';
import type { Column } from '@/components';
import { usePriceRules } from '../../hooks/usePriceRules';
import { usePriceExceptions } from '../../hooks/usePriceExceptions';
import { RuleStats } from '../../components/RuleStats';
import { RuleFormModal } from '../../components/RuleFormModal';
import { ExceptionFormModal } from '../../components/ExceptionFormModal';
import { RuleDetailModal } from '../../components/RuleDetailModal';
import type {
  PriceRule,
  PriceException,
  CreatePriceRuleInput,
  CreatePriceExceptionInput,
} from '../../services/rule.types';
import { ruleService } from '../../services/rule.service';
import styles from './RuleListPage.module.css';

export function RuleListPage() {
  const [activeTab, setActiveTab] = useState<'rules' | 'exceptions' | 'markup'>('rules');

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
      case 'special_discount':
        return <Badge variant="success">Chiết khấu Early-Bird</Badge>;
      case 'special_surcharge':
        return <Badge variant="danger">Phụ thu sự kiện DIFF</Badge>;
      case 'exclusive_offer':
        return <Badge variant="primary">Allotment VIP</Badge>;
      case 'mandatory_min_stay':
        return <Badge variant="warning">Min Stay</Badge>;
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
      header: 'Phạm vi áp dụng',
      render: (row) => <span style={{ fontSize: 'var(--text-xs)' }}>{row.scopeDescription}</span>,
    },
    {
      key: 'value',
      header: 'Công thức định mức',
      width: '160px',
      render: (row) => (
        <strong style={{ color: 'var(--color-ink)', fontFamily: 'var(--font-mono)' }}>
          {row.value} {row.unit}
        </strong>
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
      header: 'Mã biệt lệ',
      width: '150px',
      render: (row) => (
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--color-primary)' }}>
          {row.code}
        </span>
      ),
    },
    {
      key: 'partnerName',
      header: 'Khách sạn / Đối tác',
      width: '200px',
      render: (row) => (
        <div>
          <strong style={{ color: 'var(--color-ink)' }}>{row.partnerName}</strong>
          {row.seasonName && (
            <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>{row.seasonName}</div>
          )}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Loại biệt lệ',
      width: '160px',
      render: (row) => getExceptionTypeBadge(row.type),
    },
    {
      key: 'adjustment',
      header: 'Mức điều chỉnh & Điều kiện',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-accent)' }}>{row.adjustment}</div>
          <div style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)', marginTop: 2 }}>
            Điều kiện: {row.conditions}
          </div>
        </div>
      ),
    },
    {
      key: 'validTo',
      header: 'Thời hạn & Căn cứ',
      width: '180px',
      render: (row) => (
        <div style={{ fontSize: 'var(--text-xs)' }}>
          <div>
            📅 {row.validFrom} → {row.validTo}
          </div>
          <div style={{ color: 'var(--color-muted)', marginTop: 2 }}>📄 {row.documentRef}</div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '110px',
      render: (row) => (
        <button
          type="button"
          className={`${styles.toggleBtn} ${
            row.status === 'active'
              ? styles.toggleActive
              : row.status === 'expired'
              ? styles.toggleInactive
              : styles.toggleInactive
          }`}
          onClick={() => toggleExceptionStatus(row.id)}
          title="Bấm để bật/tắt kích hoạt"
        >
          {row.status === 'active' ? '● Hiệu lực' : row.status === 'expired' ? '✕ Hết hạn' : '○ Tạm dừng'}
        </button>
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
            Dành cho <strong>Manager Lưu trú</strong> thiết lập các công thức chuẩn tự động hóa tính giá tour (Phụ thu, FOC HDV, Markup) và phê duyệt các biệt lệ thương mại của đối tác chiến lược.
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
              <span>⭐ Ngoại lệ đối tác (Price Exceptions)</span>
              <span className={styles.tabCount}>{exceptionsData?.total ?? 0}</span>
            </button>

            <button
              type="button"
              className={`${styles.tab} ${activeTab === 'markup' ? styles.tabActive : ''}`}
              onClick={() => setActiveTab('markup')}
            >
              <span>📊 Chính sách Markup lợi nhuận</span>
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
                  placeholder="Tìm theo khách sạn, mã biệt lệ..."
                  value={exceptionsQuery.search ?? ''}
                  onChange={(e) => setExceptionsQuery((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
                />
                <select
                  className={styles.select}
                  value={exceptionsQuery.status ?? 'all'}
                  onChange={(e) => setExceptionsQuery((prev) => ({ ...prev, status: e.target.value, page: 1 }))}
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="active">Đang hiệu lực</option>
                  <option value="inactive">Tạm dừng</option>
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
          <div className={styles.markupGuide}>
            <div className={styles.guidelineNote}>
              <strong>📌 Hướng dẫn định mức Markup chuẩn cho phòng Lưu trú & Tour:</strong>
              <div>
                Tỷ lệ lợi nhuận định mức (Markup Margin) được thiết lập nhằm đảm bảo nhân viên kinh doanh (Seller) khi tính giá trọn gói đoàn luôn giữ được biên lợi nhuận tối thiểu cho doanh nghiệp. Khi nhân viên nhập giá bán thấp hơn mức tối thiểu, hệ thống sẽ yêu cầu Manager phê duyệt ngoại lệ.
              </div>
            </div>

            <table className={styles.markupTable}>
              <thead>
                <tr>
                  <th>Phân khúc thị trường</th>
                  <th>Quốc gia trọng điểm</th>
                  <th>Mùa Cao Điểm Hè (Markup tối thiểu)</th>
                  <th>Mùa Thấp Điểm (Markup tối thiểu)</th>
                  <th>Ghi chú điều kiện</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td><strong>Âu - Mỹ (Inbound Long-haul)</strong></td>
                  <td>Anh, Pháp, Đức, Mỹ, Úc</td>
                  <td><Badge variant="primary">+18%</Badge></td>
                  <td><Badge variant="success">+14%</Badge></td>
                  <td>Đã bao gồm chi phí bảo hiểm du lịch quốc tế và dịch vụ chăm sóc 24/7</td>
                </tr>
                <tr>
                  <td><strong>Đông Bắc Á (Inbound Short-haul)</strong></td>
                  <td>Hàn Quốc, Nhật Bản, Đài Loan</td>
                  <td><Badge variant="primary">+15%</Badge></td>
                  <td><Badge variant="success">+12%</Badge></td>
                  <td>Áp dụng cho đoàn tour ghép định kỳ và khách FIT cao cấp</td>
                </tr>
                <tr>
                  <td><strong>Nội địa & Đông Nam Á</strong></td>
                  <td>Việt Nam, Thái Lan, Singapore</td>
                  <td><Badge variant="warning">+12%</Badge></td>
                  <td><Badge variant="info">+10%</Badge></td>
                  <td>Thị trường cạnh tranh cao, ưu tiên quy mô khách đoàn số lượng lớn (Volume)</td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </div>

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
