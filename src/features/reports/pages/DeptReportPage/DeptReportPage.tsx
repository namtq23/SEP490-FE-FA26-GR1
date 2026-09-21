import { useState } from 'react';
import { Button, Spinner } from '@/components';
import { useDeptReports } from '../../hooks/useDeptReports';
import {
  PriceVarianceReport,
  ExceptionSummaryTable,
  SeasonProgressBoard,
  ExportReportModal,
} from '../../components';
import styles from './DeptReportPage.module.css';

export function DeptReportPage() {
  const {
    activeTab,
    setActiveTab,
    search,
    setSearch,
    selectedArea,
    setSelectedArea,
    selectedStar,
    setSelectedStar,
    page,
    setPage,
    pageSize,
    priceVariances,
    varianceTotal,
    exceptions,
    exceptionTotal,
    coverageData,
    loading,
    exportReportFile,
  } = useDeptReports();

  const [isExportOpen, setIsExportOpen] = useState(false);

  const getActiveExportType = () => {
    switch (activeTab) {
      case 'variance':
        return 'price_variance';
      case 'exceptions':
        return 'exceptions';
      case 'coverage':
        return 'season_coverage';
    }
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.iconBadge}>📑</div>
          <div>
            <h1 className={styles.title}>Báo cáo & Phân tích Dữ liệu Giá</h1>
            <p className={styles.subtitle}>
              Trực quan hoá chênh lệch giá các phân khúc, kiểm toán ngoại lệ và xuất báo cáo nghiệp vụ
            </p>
          </div>
        </div>

        <Button variant="primary" onClick={() => setIsExportOpen(true)}>
          📥 Xuất dữ liệu báo cáo (Excel / PDF)
        </Button>
      </header>

      {/* Tabs */}
      <div className={styles.tabBar}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'variance' ? styles.tabBtnActive : ''}`}
          onClick={() => {
            setActiveTab('variance');
            setPage(1);
          }}
        >
          <span>📊 Biến động & Chênh lệch giá</span>
          <span className={styles.countBadge}>{varianceTotal}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'exceptions' ? styles.tabBtnActive : ''}`}
          onClick={() => {
            setActiveTab('exceptions');
            setPage(1);
          }}
        >
          <span>⚖️ Kiểm toán Ngoại lệ giá</span>
          <span className={styles.countBadge}>{exceptionTotal}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'coverage' ? styles.tabBtnActive : ''}`}
          onClick={() => {
            setActiveTab('coverage');
            setPage(1);
          }}
        >
          <span>📈 Phủ giá theo Địa bàn & Mùa</span>
        </button>
      </div>

      {/* Filters (hiện khi ở tab variance hoặc exceptions) */}
      {activeTab !== 'coverage' && (
        <div className={styles.filtersBar}>
          <div className={styles.searchInputWrap}>
            <input
              type="text"
              placeholder="Tìm theo tên khách sạn, khu vực, hạng phòng hoặc mã..."
              className={styles.searchInput}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>

          {activeTab === 'variance' && (
            <>
              <select
                className={styles.selectBox}
                value={selectedArea}
                onChange={(e) => {
                  setSelectedArea(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">Tất cả Khu vực</option>
                <option value="Đà Nẵng">Đà Nẵng</option>
                <option value="Phú Quốc">Phú Quốc</option>
                <option value="Nha Trang">Nha Trang</option>
                <option value="Hà Nội">Hà Nội</option>
                <option value="Hạ Long">Hạ Long</option>
              </select>

              <select
                className={styles.selectBox}
                value={selectedStar}
                onChange={(e) => {
                  const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                  setSelectedStar(val as 3 | 4 | 5 | 'all');
                  setPage(1);
                }}
              >
                <option value="all">Tất cả Hạng sao</option>
                <option value="5">5 Sao</option>
                <option value="4">4 Sao</option>
                <option value="3">3 Sao</option>
              </select>
            </>
          )}
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className={styles.loadingWrap}>
          <Spinner text="Đang tải dữ liệu báo cáo phân tích..." />
        </div>
      ) : (
        <>
          {activeTab === 'variance' && <PriceVarianceReport rows={priceVariances} />}
          {activeTab === 'exceptions' && <ExceptionSummaryTable items={exceptions} />}
          {activeTab === 'coverage' && coverageData && (
            <SeasonProgressBoard data={coverageData} />
          )}

          {/* Phân trang */}
          {activeTab !== 'coverage' && (
            <div className={styles.pagination}>
              <span>
                Hiển thị {activeTab === 'variance' ? priceVariances.length : exceptions.length} /{' '}
                {activeTab === 'variance' ? varianceTotal : exceptionTotal} bản ghi
              </span>
              <div className={styles.pageControls}>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                >
                  ← Trước
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={
                    page * pageSize >=
                    (activeTab === 'variance' ? varianceTotal : exceptionTotal)
                  }
                  onClick={() => setPage((p) => p + 1)}
                >
                  Sau →
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Export Modal */}
      <ExportReportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        onExport={exportReportFile}
        defaultType={getActiveExportType()}
      />
    </div>
  );
}
