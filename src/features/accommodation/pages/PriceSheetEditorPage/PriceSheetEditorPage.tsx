import { useRef, useState } from 'react';
import { usePriceSheet } from '../../hooks/usePriceSheet';
import { usePriceExcel } from '../../hooks/usePriceExcel';
import {
  StatusBanner,
  HotelSeasonHeader,
  PriceMatrix,
  PriceCellModal,
  CopySeasonModal,
  PdfViewerPanel,
  SubmitApprovalModal,
  EntryProgressBreadcrumb,
  ExcelImportModal,
  type EntryStepKey,
} from '../../components';
import { Spinner } from '@/components/Spinner';
import styles from './PriceSheetEditorPage.module.css';

export function PriceSheetEditorPage() {
  const {
    hotels,
    seasons,
    segments,
    selectedHotelId,
    selectedSeasonId,
    selectedHotel,
    selectedSeason,
    currentSheet,
    activeCell,
    activeRoomType,
    activeSegment,
    isSplitPdfView,
    loading,
    saving,
    error,
    selectHotel,
    selectSeason,
    openCellModal,
    closeCellModal,
    updateCell,
    applyCells,
    saveDraft,
    submitApproval,
    copyFromSeason,
    attachPdf,
    toggleSplitPdfView,
  } = usePriceSheet();

  const [toastMessage, setToastMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isCopyModalOpen, setIsCopyModalOpen] = useState(false);
  const [isSubmitModalOpen, setIsSubmitModalOpen] = useState(false);
  const workspaceRef = useRef<HTMLDivElement>(null);

  // Nhấp vào 1 bước trên breadcrumb → đưa người dùng tới đúng chỗ cần thao tác
  const handleGoToStep = (step: EntryStepKey) => {
    switch (step) {
      case 'hotel':
        document.getElementById('hotel-select')?.focus();
        break;
      case 'season':
        document.getElementById('season-select')?.focus();
        break;
      case 'prices':
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 'pdf':
        if (!isSplitPdfView) toggleSplitPdfView();
        workspaceRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        break;
      case 'submit':
        setIsSubmitModalOpen(true);
        break;
    }
  };

  const showToast = (type: 'success' | 'error', text: string) => {
    setToastMessage({ type, text });
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  const excel = usePriceExcel({
    hotel: selectedHotel,
    season: selectedSeason,
    segments,
    sheet: currentSheet,
    applyCells,
    notify: showToast,
  });

  const handleSaveDraft = async () => {
    try {
      await saveDraft();
      showToast('success', 'Đã lưu nháp bảng giá thành công!');
    } catch {
      showToast('error', 'Có lỗi xảy ra khi lưu nháp bảng giá');
    }
  };

  const handleSubmitApproval = async (note?: string) => {
    try {
      await submitApproval(note);
      showToast('success', 'Bảng giá đã được gửi phê duyệt thành công cho Quản lý Lưu trú!');
    } catch {
      showToast('error', 'Có lỗi khi gửi phê duyệt bảng giá');
    }
  };

  const handleCopyConfirm = async (sourceSeasonId: string, adjustPercent: number) => {
    try {
      await copyFromSeason(sourceSeasonId, adjustPercent);
      showToast(
        'success',
        `Đã sao chép giá từ mùa cũ với mức điều chỉnh ${adjustPercent >= 0 ? '+' : ''}${adjustPercent}% thành công!`
      );
    } catch {
      showToast('error', 'Không thể sao chép bảng giá');
    }
  };

  const handleAttachPdf = (fileName: string, fileSize?: string) => {
    attachPdf(fileName, fileSize);
    showToast('success', `Đã đính kèm file hợp đồng: ${fileName}`);
  };

  return (
    <div className={styles.pageContainer}>
      {/* Tiêu đề trang */}
      <header className={styles.pageHeader}>
        <div className={styles.pageTitleArea}>
          <h1 className={styles.pageTitle}>
            🏨 Nhập liệu Bảng giá Lưu trú Đa chiều
          </h1>
          <p className={styles.pageSubtitle}>
            Hệ thống quản lý giá phòng hợp đồng đối tác, phân khúc quốc tịch & theo dõi phê duyệt
          </p>
        </div>
      </header>

      {/* Breadcrumb tiến trình nhập liệu (dính trên đầu khi cuộn) */}
      <EntryProgressBreadcrumb
        hotel={selectedHotel}
        season={selectedSeason}
        segments={segments}
        sheet={currentSheet}
        onGoToStep={handleGoToStep}
      />

      {/* Thông báo thao tác (Toast Alert) */}
      {toastMessage && (
        <div
          className={
            toastMessage.type === 'success' ? styles.toastSuccess : styles.toastError
          }
        >
          <span>{toastMessage.text}</span>
          <button
            type="button"
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 700 }}
            onClick={() => setToastMessage(null)}
          >
            ✕
          </button>
        </div>
      )}

      {/* 1. Track status / view return reason */}
      <StatusBanner sheet={currentSheet} />

      {/* 2. Select hotel / partner & seasons */}
      <HotelSeasonHeader
        hotels={hotels}
        seasons={seasons}
        selectedHotelId={selectedHotelId}
        selectedSeasonId={selectedSeasonId}
        selectedHotel={selectedHotel}
        selectedSeason={selectedSeason}
        currentSheet={currentSheet}
        isSplitPdfView={isSplitPdfView}
        saving={saving}
        onSelectHotel={selectHotel}
        onSelectSeason={selectSeason}
        onToggleSplitPdfView={toggleSplitPdfView}
        onOpenCopyModal={() => setIsCopyModalOpen(true)}
        onSaveDraft={handleSaveDraft}
        onOpenSubmitModal={() => setIsSubmitModalOpen(true)}
        onExportExcel={excel.exportExcel}
        onImportExcel={excel.importFile}
      />

      {/* Vùng làm việc chính: Hỗ trợ Split View song song giữa Ma trận và Hợp đồng PDF */}
      {loading ? (
        <div className={styles.loadingCenter}>
          <Spinner size="lg" text="Đang tải dữ liệu ma trận bảng giá..." />
        </div>
      ) : error ? (
        <div className={styles.toastError}>{error}</div>
      ) : (
        <div
          ref={workspaceRef}
          className={isSplitPdfView ? styles.workspaceSplit : styles.workspaceSingle}
        >
          {/* 3. Enter price sheet (multi-dimensional) */}
          <PriceMatrix
            hotel={selectedHotel}
            segments={segments}
            sheet={currentSheet}
            onCellClick={openCellModal}
          />

          {/* 4. Attach source PDF & Document Reader */}
          {isSplitPdfView && (
            <PdfViewerPanel
              sheet={currentSheet}
              hotel={selectedHotel}
              onAttachPdf={handleAttachPdf}
              onClose={toggleSplitPdfView}
            />
          )}
        </div>
      )}

      {/* Modal chỉnh sửa từng ô giá chi tiết */}
      <PriceCellModal
        isOpen={Boolean(activeCell || (activeRoomType && activeSegment))}
        cell={activeCell}
        roomType={activeRoomType}
        segment={activeSegment}
        onClose={closeCellModal}
        onSave={updateCell}
      />

      {/* Modal sao chép giá từ mùa trước */}
      <CopySeasonModal
        isOpen={isCopyModalOpen}
        seasons={seasons}
        currentSeasonId={selectedSeasonId}
        onClose={() => setIsCopyModalOpen(false)}
        onConfirm={handleCopyConfirm}
      />

      {/* Xem trước dữ liệu nhập từ Excel */}
      <ExcelImportModal
        preview={excel.preview}
        onClose={excel.closePreview}
        onConfirm={excel.confirmImport}
      />

      {/* 5. Submit for approval Modal */}
      <SubmitApprovalModal
        isOpen={isSubmitModalOpen}
        sheet={currentSheet}
        hotel={selectedHotel}
        segments={segments}
        onClose={() => setIsSubmitModalOpen(false)}
        onSubmit={handleSubmitApproval}
      />
    </div>
  );
}
