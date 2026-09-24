import { useRef } from 'react';
import type { Id } from '@/types/common';
import type { Hotel, Season, PriceSheet } from '../../services/price.types';
import { Button } from '@/components/Button';
import { Badge } from '@/components/Badge';
import styles from './HotelSeasonHeader.module.css';

interface HotelSeasonHeaderProps {
  hotels: Hotel[];
  seasons: Season[];
  selectedHotelId: Id;
  selectedSeasonId: Id;
  selectedHotel?: Hotel;
  selectedSeason?: Season;
  currentSheet?: PriceSheet;
  isSplitPdfView: boolean;
  saving?: boolean;
  onSelectHotel: (id: Id) => void;
  onSelectSeason: (id: Id) => void;
  onToggleSplitPdfView: () => void;
  onOpenCopyModal: () => void;
  onSaveDraft: () => void;
  onOpenSubmitModal: () => void;
  onExportExcel: () => void;
  onImportExcel: (file: File) => void;
}

export function HotelSeasonHeader({
  hotels,
  seasons,
  selectedHotelId,
  selectedSeasonId,
  selectedHotel,
  selectedSeason,
  currentSheet,
  isSplitPdfView,
  saving,
  onSelectHotel,
  onSelectSeason,
  onToggleSplitPdfView,
  onOpenCopyModal,
  onSaveDraft,
  onOpenSubmitModal,
  onExportExcel,
  onImportExcel,
}: HotelSeasonHeaderProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Render số sao
  const renderStars = (stars: number) => '★'.repeat(stars);

  return (
    <div className={styles.container}>
      <div className={styles.topRow}>
        {/* Bộ chọn Khách sạn và Mùa áp dụng */}
        <div className={styles.selectorsGroup}>
          <div className={styles.selectWrapper}>
            <label htmlFor="hotel-select" className={styles.label}>
              1. Khách sạn / Đối tác lưu trú
            </label>
            <select
              id="hotel-select"
              className={styles.select}
              value={selectedHotelId}
              onChange={(e) => onSelectHotel(e.target.value)}
            >
              {hotels.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.star}★ {h.fiveStarClass === 'international' ? 'Quốc tế' : h.fiveStarClass === 'local' ? 'Nội địa' : ''} - {h.area})
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selectWrapper}>
            <label htmlFor="season-select" className={styles.label}>
              2. Mùa du lịch áp dụng
            </label>
            <select
              id="season-select"
              className={styles.select}
              value={selectedSeasonId}
              onChange={(e) => onSelectSeason(e.target.value)}
            >
              {seasons.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.type === 'peak' ? 'Cao điểm' : 'Thấp điểm'}: {s.fromDate} - {s.toDate})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Nhóm nút hành động */}
        <div className={styles.actionsGroup}>
          <Button
            type="button"
            variant={isSplitPdfView ? 'primary' : 'secondary'}
            size="sm"
            onClick={onToggleSplitPdfView}
            title="Bật/tắt xem hợp đồng PDF song song với ma trận nhập giá"
          >
            {isSplitPdfView ? '✕ Đóng Split PDF' : '📄 Soi Hợp đồng PDF'}
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onOpenCopyModal}
            title="Sao chép toàn bộ giá từ mùa trước và tăng/giảm %"
          >
            📋 Sao chép mùa cũ
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onExportExcel}
            title="Tải ma trận giá ra file Excel để sửa hàng loạt"
          >
            ⬇️ Xuất Excel
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            disabled={saving}
            title="Nhập lại file Excel đã sửa — sẽ xem trước thay đổi trước khi áp dụng"
          >
            ⬆️ Nhập Excel
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.csv,.txt"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportExcel(file);
              e.target.value = ''; // cho phép chọn lại cùng 1 file
            }}
          />

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={onSaveDraft}
            disabled={saving}
          >
            {saving ? 'Đang lưu...' : '💾 Lưu nháp'}
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={onOpenSubmitModal}
            disabled={saving}
          >
            🚀 Gửi phê duyệt
          </Button>
        </div>
      </div>

      {/* Thẻ tóm tắt thông tin khách sạn đã chọn */}
      {selectedHotel && (
        <div className={styles.hotelDetailsCard}>
          <div className={styles.hotelMetaLeft}>
            <div className={styles.hotelName}>
              <span>{selectedHotel.name}</span>
              <span className={styles.stars}>{renderStars(selectedHotel.star)}</span>
            </div>
            {selectedHotel.fiveStarClass && (
              <Badge variant={selectedHotel.fiveStarClass === 'international' ? 'primary' : 'info'}>
                5★ {selectedHotel.fiveStarClass === 'international' ? 'Chuỗi Quốc tế' : 'Thương hiệu Local'}
              </Badge>
            )}
            <span className={styles.infoTag}>
              📍 <strong>Khu vực:</strong> {selectedHotel.area} ({selectedHotel.address})
            </span>
            <span className={styles.infoTag}>
              🏢 <strong>Tập đoàn:</strong> {selectedHotel.partnerName}
            </span>
          </div>

          <div className={styles.hotelMetaRight}>
            {selectedHotel.contractContact && (
              <span className={styles.contactBadge}>
                👤 {selectedHotel.contractContact} {selectedHotel.phone ? `(${selectedHotel.phone})` : ''}
              </span>
            )}
            {selectedSeason && (
              <Badge variant={selectedSeason.type === 'peak' ? 'warning' : 'default'}>
                {selectedSeason.type === 'peak' ? 'Mùa Cao điểm' : 'Mùa Thấp điểm'} ({selectedSeason.year})
              </Badge>
            )}
            {currentSheet?.sourcePdfName && (
              <span className={styles.infoTag} style={{ color: 'var(--color-primary)' }}>
                📎 Có file PDF: {currentSheet.sourcePdfName}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
