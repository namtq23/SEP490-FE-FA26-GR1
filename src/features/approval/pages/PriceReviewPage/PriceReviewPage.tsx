import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Badge, Spinner } from '@/components';
import { usePriceReview } from '../../hooks/usePriceReview';
import { PriceMatrixView } from '../../components/PriceMatrixView';
import { PdfViewerMock } from '../../components/PdfViewerMock';
import { ApprovePriceModal } from '../../components/ApprovePriceModal';
import { ReturnPriceModal } from '../../components/ReturnPriceModal';
import { EditHistoryModal } from '../../components/EditHistoryModal';
import type { ApprovePriceInput, ReturnPriceInput } from '../../services/approval.types';
import styles from './PriceReviewPage.module.css';

export function PriceReviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    detail,
    loading,
    actionLoading,
    error,
    approveSheet,
    returnSheet,
  } = usePriceReview(id);

  const [openApproveModal, setOpenApproveModal] = useState(false);
  const [openReturnModal, setOpenReturnModal] = useState(false);
  const [openHistoryModal, setOpenHistoryModal] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{
    type: 'success' | 'danger';
    text: string;
  } | null>(null);

  const [splitMode, setSplitMode] = useState<'default' | '5050' | 'matrixWide' | 'pdfWide'>('default');

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <Spinner text="Đang tải dữ liệu thẩm định bảng giá..." />
      </div>
    );
  }

  if (error || !detail) {
    return (
      <div className={styles.page}>
        <div className={`${styles.alertBox} ${styles.alertDanger}`}>
          <span>{error || 'Không tìm thấy hồ sơ bảng giá yêu cầu.'}</span>
          <Button size="sm" variant="secondary" onClick={() => navigate('/approval')}>
            Quay lại hàng đợi
          </Button>
        </div>
      </div>
    );
  }

  const handleConfirmApprove = async (input: Omit<ApprovePriceInput, 'sheetId'>) => {
    try {
      await approveSheet(input);
      setOpenApproveModal(false);
      setFeedbackMsg({
        type: 'success',
        text: `✓ Bảng giá ${detail.sheetCode} đã được phê duyệt thành công và kích hoạt trên hệ thống!`,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Có lỗi khi phê duyệt');
    }
  };

  const handleConfirmReturn = async (input: Omit<ReturnPriceInput, 'sheetId'>) => {
    try {
      await returnSheet(input);
      setOpenReturnModal(false);
      setFeedbackMsg({
        type: 'danger',
        text: `↩ Bảng giá ${detail.sheetCode} đã được trả về cho nhân viên ${detail.submittedBy.name} chỉnh sửa.`,
      });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Có lỗi khi trả về hồ sơ');
    }
  };

  const getStatusBadge = () => {
    switch (detail.status) {
      case 'pending':
        return <Badge variant="warning">⏳ Chờ duyệt</Badge>;
      case 'approved':
        return <Badge variant="success">✓ Đã phê duyệt</Badge>;
      case 'returned':
        return <Badge variant="danger">↩ Yêu cầu sửa</Badge>;
      default:
        return <Badge>{detail.status}</Badge>;
    }
  };

  const getSplitClass = () => {
    switch (splitMode) {
      case '5050':
        return styles.splitMode5050;
      case 'matrixWide':
        return styles.splitModeMatrixWide;
      case 'pdfWide':
        return styles.splitModePdfWide;
      default:
        return '';
    }
  };

  return (
    <div className={styles.page}>
      {feedbackMsg && (
        <div
          className={`${styles.alertBox} ${
            feedbackMsg.type === 'success' ? styles.alertSuccess : styles.alertDanger
          }`}
        >
          <span>{feedbackMsg.text}</span>
          <button
            type="button"
            onClick={() => setFeedbackMsg(null)}
            style={{ background: 'none', border: 'none', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>
      )}

      <header className={styles.topBar}>
        <div className={styles.leftInfo}>
          <button
            type="button"
            className={styles.btnBack}
            onClick={() => navigate('/approval')}
          >
            ← Hàng đợi
          </button>

          <div className={styles.hotelHeader}>
            <div className={styles.hotelTitleRow}>
              <h1 className={styles.hotelName}>{detail.hotelName}</h1>
              <span className={styles.stars}>{'★'.repeat(detail.star)}</span>
              {detail.fiveStarClass && (
                <Badge variant="info">{detail.fiveStarClass}</Badge>
              )}
              {getStatusBadge()}
            </div>
            <div className={styles.metaRow}>
              <span>Mã: <strong>{detail.sheetCode}</strong></span>
              <span>•</span>
              <span>Khu vực: {detail.area}</span>
              <span>•</span>
              <span>Mùa: <strong>{detail.seasonName}</strong></span>
              <span>•</span>
              <span>Nộp bởi: <strong>{detail.submittedBy.name}</strong></span>
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Button
            variant="ghost"
            onClick={() => setOpenHistoryModal(true)}
            icon="🕒"
          >
            Lịch sử ({detail.history.length})
          </Button>

          {detail.status === 'pending' && (
            <>
              <Button
                variant="danger"
                onClick={() => setOpenReturnModal(true)}
                disabled={actionLoading}
                icon="↩"
              >
                Trả về yêu cầu sửa
              </Button>
              <Button
                variant="primary"
                onClick={() => setOpenApproveModal(true)}
                disabled={actionLoading}
                icon="✓"
              >
                Phê duyệt giá
              </Button>
            </>
          )}

          {detail.status === 'approved' && (
            <Badge variant="success">
              Đã duyệt bởi {detail.reviewedBy?.name ?? 'Manager'}
            </Badge>
          )}

          {detail.status === 'returned' && (
            <Badge variant="danger">
              Đã trả về bởi {detail.reviewedBy?.name ?? 'Manager'}
            </Badge>
          )}
        </div>
      </header>

      {detail.note && (
        <div className={styles.staffNoteBanner}>
          <div className={styles.staffNoteTitle}>
            <span>📝</span>
            <span>Ghi chú từ nhân viên nhập ({detail.submittedBy.name}):</span>
          </div>
          <div className={styles.staffNoteContent}>{detail.note}</div>
        </div>
      )}

      <div className={styles.splitToggleBar}>
        <span>Tỉ lệ màn hình:</span>
        <button
          type="button"
          className={`${styles.btnSplitToggle} ${
            splitMode === 'default' ? styles.btnSplitToggleActive : ''
          }`}
          onClick={() => setSplitMode('default')}
        >
          Chuẩn (55/45)
        </button>
        <button
          type="button"
          className={`${styles.btnSplitToggle} ${
            splitMode === '5050' ? styles.btnSplitToggleActive : ''
          }`}
          onClick={() => setSplitMode('5050')}
        >
          Cân bằng (50/50)
        </button>
        <button
          type="button"
          className={`${styles.btnSplitToggle} ${
            splitMode === 'matrixWide' ? styles.btnSplitToggleActive : ''
          }`}
          onClick={() => setSplitMode('matrixWide')}
        >
          Rộng Bảng giá (70/30)
        </button>
        <button
          type="button"
          className={`${styles.btnSplitToggle} ${
            splitMode === 'pdfWide' ? styles.btnSplitToggleActive : ''
          }`}
          onClick={() => setSplitMode('pdfWide')}
        >
          Rộng Tài liệu PDF (30/70)
        </button>
      </div>

      <div className={`${styles.splitScreen} ${getSplitClass()}`}>
        {/* Cột trái: Ma trận bảng giá */}
        <div>
          <PriceMatrixView
            roomTypes={detail.roomTypes}
            segments={detail.segments}
            cells={detail.cells}
            seasonName={detail.seasonName}
          />
        </div>

        {/* Cột phải: Viewer hợp đồng gốc đính kèm */}
        <div>
          <PdfViewerMock
            fileName={detail.sourcePdfName}
            hotelName={detail.hotelName}
            seasonName={detail.seasonName}
            sheetCode={detail.sheetCode}
          />
        </div>
      </div>

      {openApproveModal && (
        <ApprovePriceModal
          detail={detail}
          onClose={() => setOpenApproveModal(false)}
          onConfirm={handleConfirmApprove}
          loading={actionLoading}
        />
      )}

      {openReturnModal && (
        <ReturnPriceModal
          detail={detail}
          onClose={() => setOpenReturnModal(false)}
          onConfirm={handleConfirmReturn}
          loading={actionLoading}
        />
      )}

      {openHistoryModal && (
        <EditHistoryModal
          history={detail.history}
          onClose={() => setOpenHistoryModal(false)}
        />
      )}
    </div>
  );
}
