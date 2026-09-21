import { useState, useRef } from 'react';
import type { PriceSheet, Hotel } from '../../services/price.types';
import { Button } from '@/components/Button';
import styles from './PdfViewerPanel.module.css';

interface PdfViewerPanelProps {
  sheet?: PriceSheet;
  hotel?: Hotel;
  onAttachPdf: (fileName: string, fileSize?: string) => void;
  onClose: () => void;
}

export function PdfViewerPanel({ sheet, hotel, onAttachPdf, onClose }: PdfViewerPanelProps) {
  const [page, setPage] = useState(2); // Mặc định mở Trang 2 (Trang có bảng giá & phụ thu)
  const [zoom, setZoom] = useState(100);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasPdf = Boolean(sheet?.sourcePdfName);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const sizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;
      onAttachPdf(file.name, sizeStr);
    }
  };

  const handleAttachSample = () => {
    onAttachPdf(`Contract_${hotel?.name.replace(/\s+/g, '_') ?? 'Partner'}_2026.pdf`, '3.8 MB');
  };

  return (
    <div className={styles.panel}>
      {/* Ẩn file input phục vụ upload */}
      <input
        type="file"
        accept=".pdf"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />

      {/* Header điều khiển */}
      <div className={styles.panelHeader}>
        <div className={styles.titleArea}>
          <span className={styles.title}>📄 Hợp đồng & Bảng giá gốc (PDF)</span>
        </div>
        <div className={styles.controls}>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
            title="Đính kèm file PDF khác từ máy tính"
          >
            📎 {hasPdf ? 'Thay đổi PDF' : 'Tải lên PDF'}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onClose}
            title="Tắt chế độ xem tài liệu song song"
          >
            ✕
          </Button>
        </div>
      </div>

      {/* Thanh thông tin file */}
      {hasPdf && (
        <div className={styles.fileBar}>
          <div className={styles.fileInfo}>
            <span>Tệp đang mở:</span>
            <span className={styles.fileName}>{sheet?.sourcePdfName}</span>
            <span>({sheet?.sourcePdfSize ?? '3.5 MB'})</span>
          </div>
          <div>Đối tác: {hotel?.partnerName ?? 'Khách sạn đối tác'}</div>
        </div>
      )}

      {hasPdf ? (
        <>
          {/* Toolbar tài liệu PDF */}
          <div className={styles.viewerToolbar}>
            <div className={styles.pageNav}>
              <button
                type="button"
                className={styles.toolBtn}
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                ◀ Trang trước
              </button>
              <span>
                Trang <strong>{page}</strong> / 4
              </span>
              <button
                type="button"
                className={styles.toolBtn}
                disabled={page >= 4}
                onClick={() => setPage((p) => Math.min(4, p + 1))}
              >
                Trang sau ▶
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <button
                type="button"
                className={styles.toolBtn}
                onClick={() => setZoom((z) => Math.max(80, z - 10))}
              >
                -
              </button>
              <span>{zoom}%</span>
              <button
                type="button"
                className={styles.toolBtn}
                onClick={() => setZoom((z) => Math.min(130, z + 10))}
              >
                +
              </button>
            </div>
          </div>

          {/* Khung nội dung tài liệu đối chiếu song song */}
          <div className={styles.viewerBody}>
            <div
              className={styles.pdfPage}
              style={{ transform: `scale(${zoom / 100})`, transformOrigin: 'top center' }}
            >
              {page === 1 && (
                <div>
                  <div className={styles.pdfHeader}>
                    <div>CỘNG HOÀ XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                    <div style={{ fontSize: '11px', fontWeight: 600 }}>
                      Độc lập - Tự do - Hạnh phúc
                    </div>
                    <div className={styles.contractTitle}>HỢP ĐỒNG DỊCH VỤ LƯU TRÚ VÀ PHÒNG NGHỈ</div>
                    <div className={styles.contractSub}>
                      Số: {hotel?.id.toUpperCase()}-2026/HD-LƯUTRÚ | Năm 2026
                    </div>
                  </div>

                  <p>
                    <strong>BÊN A (Khách hàng lữ hành):</strong> CÔNG TY DU LỊCH & LỮ HÀNH VIỆT
                    NAM (TRAVEL ERP SYSTEM)
                  </p>
                  <p>
                    <strong>BÊN B (Đơn vị cung cấp dịch vụ):</strong> {hotel?.name} (Trực thuộc{' '}
                    {hotel?.partnerName})
                  </p>
                  <p>
                    <strong>Địa chỉ:</strong> {hotel?.address}
                  </p>
                  <p>
                    <strong>Người đại diện:</strong> {hotel?.contractContact ?? 'Giám đốc Kinh doanh'}
                  </p>

                  <div className={styles.clauseTitle}>ĐIỀU 1: PHẠM VI DỊCH VỤ VÀ NGUYÊN TẮC ÁP DỤNG</div>
                  <p>
                    Bên B đồng ý cung cấp phòng nghỉ tiêu chuẩn {hotel?.star} sao và các dịch vụ đi kèm
                    cho các đoàn khách của Bên A trong suốt thời gian hiệu lực của Hợp đồng theo các
                    mức giá ưu đãi (Giá Offer) quy định tại Điều 3.
                  </p>

                  <div className={styles.clauseTitle}>ĐIỀU 2: TIÊU CHUẨN DỊCH VỤ PHÒNG NGHỈ</div>
                  <p>
                    - Giờ nhận phòng (Check-in): 14:00 | Giờ trả phòng (Check-out): 12:00 trưa.
                    <br />- Giá phòng đã bao gồm ăn sáng buffet hàng ngày dành cho số lượng khách tiêu
                    chuẩn theo từng hạng phòng.
                  </p>
                </div>
              )}

              {page === 2 && (
                <div>
                  <div className={styles.pdfHeader}>
                    <div style={{ fontSize: '11px', color: '#666' }}>
                      PHỤ LỤC 01: BIỂU GIÁ PHÒNG THEO PHÂN KHÚC & MÙA (TRANG 2/4)
                    </div>
                    <div style={{ fontWeight: 800, fontSize: '14px', marginTop: '4px' }}>
                      BẢNG GIÁ HỢP ĐỒNG ÁP DỤNG MÙA CAO ĐIỂM 2026
                    </div>
                  </div>

                  <div className={styles.clauseTitle}>ĐIỀU 3: KHUNG GIÁ PHÒNG VÀ PHÂN KHÚC THỊ TRƯỜNG</div>
                  <p style={{ fontSize: '12px', margin: '4px 0' }}>
                    (Đơn vị tính: VNĐ / phòng / đêm - Đã gồm 8% VAT & 5% phí phục vụ)
                  </p>

                  <table className={styles.contractTable}>
                    <thead>
                      <tr>
                        <th>Hạng phòng</th>
                        <th>DOM/SEA</th>
                        <th>WESTERN</th>
                        <th>NEA</th>
                        <th>INDIA/ME</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>Deluxe Ocean</strong></td>
                        <td>1.950.000</td>
                        <td style={{ color: '#b4472e', fontWeight: 700 }}>2.150.000</td>
                        <td>2.050.000</td>
                        <td>2.100.000</td>
                      </tr>
                      <tr>
                        <td><strong>Suite Ocean</strong></td>
                        <td>3.400.000</td>
                        <td>3.750.000</td>
                        <td>3.600.000</td>
                        <td>3.650.000</td>
                      </tr>
                      <tr>
                        <td><strong>Pool Villa 2PN</strong></td>
                        <td>6.800.000</td>
                        <td>7.600.000</td>
                        <td>7.200.000</td>
                        <td>7.400.000</td>
                      </tr>
                    </tbody>
                  </table>

                  <div className={styles.highlightBox}>
                    <strong>📌 ĐIỀU KHOẢN PHỤ THU BẮT BUỘC (QUẢN LÝ LƯU Ý):</strong>
                    <br />
                    1. <strong>Phụ thu cuối tuần (Thứ 6 & Thứ 7):</strong> Áp dụng phụ thu{' '}
                    <strong>250.000 VNĐ / phòng / đêm</strong> cho hạng Deluxe và{' '}
                    <strong>400.000 VNĐ</strong> cho hạng Suite.
                    <br />
                    2. <strong>Giường phụ (Extra bed):</strong> 600.000 VNĐ / đêm gồm ăn sáng.
                    <br />
                    3. <strong>Khách Âu - Mỹ (Western):</strong> Ưu tiên sắp xếp tầng cao và hướng
                    biển trực diện.
                  </div>

                  <div className={styles.clauseTitle}>ĐIỀU 4: CHÍNH SÁCH BỮA ĂN VÀ TRẺ EM</div>
                  <p>
                    - Trẻ em dưới 6 tuổi: Miễn phí ngủ chung giường bố mẹ (tối đa 01 trẻ/phòng).
                    <br />- Trẻ em từ 6 đến 11 tuổi: Phụ thu ăn sáng 200.000 VNĐ/trẻ/ngày.
                  </p>
                </div>
              )}

              {page === 3 && (
                <div>
                  <div className={styles.pdfHeader}>
                    <div style={{ fontSize: '11px', color: '#666' }}>TRANG 3/4: ĐIỀU KHOẢN VẬN HÀNH</div>
                    <div style={{ fontWeight: 800, fontSize: '14px', marginTop: '4px' }}>
                      QUY ĐỊNH ĐẶT PHÒNG, ĐẶT CỌC & HUỶ PHÒNG
                    </div>
                  </div>

                  <div className={styles.clauseTitle}>ĐIỀU 5: THỜI HẠN BÁO TRƯỚC (CUT-OFF DATE)</div>
                  <p>
                    - Mùa Cao điểm: Bên A cần gửi danh sách khách (Rooming list) trước ngày nhận phòng ít
                    nhất 14 ngày.
                    <br />- Mùa Thấp điểm: Thời hạn gửi danh sách là 07 ngày trước ngày nhận phòng.
                  </p>

                  <div className={styles.clauseTitle}>ĐIỀU 6: CHÍNH SÁCH HUỶ PHÒNG (CANCELLATION)</div>
                  <p>
                    - Huỷ trước 14 ngày: Không tính phí phạt.
                    <br />- Huỷ từ 7 - 13 ngày: Phạt 50% tiền phòng đêm đầu tiên.
                    <br />- Huỷ trong vòng 7 ngày hoặc không đến (No-show): Phạt 100% tổng tiền phòng
                    của kỳ lưu trú.
                  </p>
                </div>
              )}

              {page === 4 && (
                <div>
                  <div className={styles.pdfHeader}>
                    <div style={{ fontSize: '11px', color: '#666' }}>TRANG 4/4: HIỆU LỰC & KÝ KẾT</div>
                    <div style={{ fontWeight: 800, fontSize: '14px', marginTop: '4px' }}>
                      XÁC NHẬN CỦA ĐẠI DIỆN HAI BÊN
                    </div>
                  </div>

                  <div className={styles.clauseTitle}>ĐIỀU 7: HIỆU LỰC HỢP ĐỒNG</div>
                  <p>
                    Hợp đồng này có hiệu lực kể từ ngày ký đến hết ngày 31 tháng 12 năm 2026. Hợp đồng
                    được lập thành 04 bản có giá trị pháp lý như nhau, mỗi bên giữ 02 bản.
                  </p>

                  <div className={styles.stampArea}>
                    <div>
                      <div>ĐẠI DIỆN BÊN A</div>
                      <div style={{ fontSize: '10px', color: '#777' }}>(Ký, đóng dấu)</div>
                      <div className={styles.stamp}>ĐÃ KÝ DUYỆT</div>
                      <div style={{ marginTop: '4px' }}>Nguyễn Văn Thành (Phó TGĐ)</div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div>ĐẠI DIỆN BÊN B</div>
                      <div style={{ fontSize: '10px', color: '#777' }}>(Ký, đóng dấu)</div>
                      <div className={styles.stamp} style={{ marginLeft: 'auto' }}>
                        ĐÃ ĐÓNG DẤU
                      </div>
                      <div style={{ marginTop: '4px' }}>{hotel?.contractContact ?? 'Sales Director'}</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        /* Trạng thái chưa đính kèm file PDF */
        <div className={styles.uploadEmpty}>
          <div className={styles.uploadBox}>
            <div className={styles.uploadIcon}>📑</div>
            <div style={{ fontWeight: 700, fontSize: 'var(--text-md)', color: 'var(--color-ink)' }}>
              Chưa có hợp đồng PDF đính kèm
            </div>
            <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)', margin: 0 }}>
              Đính kèm bản scan Hợp đồng đối tác (.pdf) để lưu trữ nguồn giá và đối chiếu song song
              khi nhập liệu ma trận.
            </p>
            <div style={{ display: 'flex', gap: '8px', marginTop: 'var(--space-2)' }}>
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
              >
                Tải file PDF từ máy
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={handleAttachSample}
              >
                Dùng file hợp đồng mẫu
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
