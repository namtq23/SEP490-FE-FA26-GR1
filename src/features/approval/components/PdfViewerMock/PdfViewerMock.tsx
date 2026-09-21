import { useState } from 'react';
import styles from './PdfViewerMock.module.css';

interface Props {
  fileName?: string;
  hotelName: string;
  seasonName: string;
  sheetCode: string;
}

export function PdfViewerMock({
  fileName = 'Bao_gia_hop_dong_goc.pdf',
  hotelName,
  seasonName,
  sheetCode,
}: Props) {
  const [page, setPage] = useState(1);
  const [zoom, setZoom] = useState(100);

  const totalPages = 3;

  const handleZoomIn = () => setZoom((z) => Math.min(z + 15, 160));
  const handleZoomOut = () => setZoom((z) => Math.max(z - 15, 70));
  const handleResetZoom = () => setZoom(100);

  return (
    <div className={styles.container}>
      <div className={styles.toolbar}>
        <div className={styles.fileInfo}>
          <span className={styles.pdfIcon}>📄 PDF</span>
          <span className={styles.fileName} title={fileName}>
            {fileName}
          </span>
        </div>

        <div className={styles.controls}>
          <button
            type="button"
            className={styles.btnTool}
            onClick={() => setPage((p) => Math.max(p - 1, 1))}
            disabled={page === 1}
            title="Trang trước"
          >
            ◀
          </button>
          <span className={styles.pageIndicator}>
            Trang {page} / {totalPages}
          </span>
          <button
            type="button"
            className={styles.btnTool}
            onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
            disabled={page === totalPages}
            title="Trang kế tiếp"
          >
            ▶
          </button>

          <span style={{ color: '#666' }}>|</span>

          <button
            type="button"
            className={styles.btnTool}
            onClick={handleZoomOut}
            title="Thu nhỏ"
          >
            🔍 -
          </button>
          <span
            className={styles.zoomIndicator}
            onClick={handleResetZoom}
            style={{ cursor: 'pointer' }}
            title="Nhấn để về 100%"
          >
            {zoom}%
          </span>
          <button
            type="button"
            className={styles.btnTool}
            onClick={handleZoomIn}
            title="Phóng to"
          >
            🔍 +
          </button>

          <span style={{ color: '#666' }}>|</span>

          <button
            type="button"
            className={styles.btnTool}
            onClick={() => alert(`Đang tải file gốc: ${fileName}`)}
            title="Tải văn bản gốc"
          >
            ⬇ Tải về
          </button>
        </div>
      </div>

      <div className={styles.viewport}>
        <div
          className={styles.paper}
          style={{ transform: `scale(${zoom / 100})` }}
        >
          {page === 1 && (
            <div>
              <header className={styles.docHeader}>
                <div>
                  <div className={styles.docBrand}>{hotelName}</div>
                  <div className={styles.docBrandSub}>Bộ phận Kinh doanh & Hợp đồng Đại lý</div>
                </div>
                <div className={styles.docMeta}>
                  <div>Mã lưu trữ: <strong>{sheetCode}</strong></div>
                  <div>Ngày lập: 15/09/2026</div>
                  <div>Tài liệu: Hợp đồng mật (Confidential)</div>
                </div>
              </header>

              <div className={styles.docTitle}>
                PHỤ LỤC HỢP ĐỒNG BẢNG GIÁ ĐẠI LÝ LỮ HÀNH
              </div>
              <div className={styles.docSubtitle}>
                Áp dụng cho đối tác: ERP TRAVEL ERP SYSTEM — {seasonName.toUpperCase()}
              </div>

              <div className={styles.sectionTitle}>
                I. BẢNG GIÁ PHÒNG TIÊU CHUẨN (CONFIDENTIAL CONTRACT RATES)
              </div>
              <p style={{ margin: '4px 0', fontSize: '11px', color: '#444' }}>
                Đơn vị tính: VNĐ / phòng / đêm. Đã bao gồm 5% phí phục vụ và 8% thuế GTGT.
              </p>

              <table className={styles.docTable}>
                <thead>
                  <tr>
                    <th>Hạng phòng</th>
                    <th>Giá Công bố (Rack Rate)</th>
                    <th>Giá Đại lý NET (Âu-Mỹ)</th>
                    <th>Giá Đại lý NET (Đông Bắc Á)</th>
                    <th>Giá Đại lý NET (Nội địa)</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>Superior Room</strong></td>
                    <td>4.500.000</td>
                    <td><strong>2.650.000</strong> (Ưu đãi)</td>
                    <td>2.850.000</td>
                    <td>2.450.000</td>
                  </tr>
                  <tr>
                    <td><strong>Deluxe Ocean View</strong></td>
                    <td>5.600.000</td>
                    <td><strong>3.200.000</strong> (Ưu đãi)</td>
                    <td>3.450.000</td>
                    <td>3.200.000</td>
                  </tr>
                  <tr>
                    <td><strong>Studio Suite Ocean</strong></td>
                    <td>7.800.000</td>
                    <td>4.800.000</td>
                    <td><strong>4.500.000</strong> (Ưu đãi)</td>
                    <td>4.400.000</td>
                  </tr>
                  <tr className={styles.highlightRow}>
                    <td><strong>Ocean Pool Villa (2BR)</strong></td>
                    <td>14.000.000</td>
                    <td><strong>8.300.000</strong> (Ưu đãi độc quyền)</td>
                    <td>9.200.000</td>
                    <td>8.800.000</td>
                  </tr>
                </tbody>
              </table>

              <div className={styles.sectionTitle}>
                II. CHÍNH SÁCH PHỤ THU & ĐIỀU KIỆN ÁP DỤNG
              </div>
              <div className={styles.docNote}>
                <strong>Phụ thu cuối tuần (Thứ Sáu & Thứ Bảy):</strong>
                <ul style={{ margin: '4px 0 0 16px', padding: 0 }}>
                  <li>Hạng Superior / Deluxe: +300.000 VNĐ / phòng / đêm</li>
                  <li>Hạng Suite: +500.000 VNĐ / phòng / đêm</li>
                  <li>Hạng Villa: +800.000 VNĐ / villa / đêm</li>
                  <li>Giai đoạn Lễ hội Pháo hoa quốc tế (DIFF): phụ thu đặc biệt +800.000 VNĐ/đêm/phòng</li>
                </ul>
              </div>

              <div className={styles.signatures}>
                <div className={styles.signBlock}>
                  <div className={styles.signTitle}>ĐẠI DIỆN ĐẠI LÝ LỮ HÀNH</div>
                  <div className={styles.signRole}>Giám đốc Sản phẩm & Định giá</div>
                  <div className={styles.signName}>Trần Thị Bích</div>
                </div>

                <div className={styles.signBlock}>
                  <div className={styles.signTitle}>ĐẠI DIỆN KHÁCH SẠN</div>
                  <div className={styles.signRole}>Director of Sales & Marketing</div>
                  <div className={styles.stampMock}>ĐÃ KÝ & ĐÓNG DẤU</div>
                  <div className={styles.signName}>Hoàng Minh</div>
                </div>
              </div>
            </div>
          )}

          {page === 2 && (
            <div>
              <div className={styles.sectionTitle}>
                III. CHÍNH SÁCH BỮA ĂN VÀ TRẺ EM ĐI KÈM
              </div>
              <p>1. Bữa ăn sáng tiêu chuẩn quốc tế đã bao gồm trong giá phòng cho số lượng khách tiêu chuẩn.</p>
              <p>2. Trẻ em dưới 6 tuổi: Miễn phí tiền phòng và ăn sáng khi ngủ chung giường với bố mẹ (tối đa 01 trẻ/phòng).</p>
              <p>3. Trẻ em từ 6 đến dưới 12 tuổi: Phụ thu ăn sáng 350.000 VNĐ / trẻ / bữa.</p>
              <p>4. Khách thứ 3 (từ 12 tuổi trở lên): Bắt buộc kê giường phụ (Extra bed) 850.000 VNĐ / đêm bao gồm ăn sáng.</p>

              <div className={styles.sectionTitle}>
                IV. CHÍNH SÁCH HOÀN HỦY VÀ PHẠT HỦY ĐOÀN
              </div>
              <p>• Hủy trước 30 ngày so với ngày nhận phòng: Không tính phí phạt.</p>
              <p>• Hủy từ 15 đến 29 ngày: Tính 50% tổng giá trị đêm phòng đầu tiên của đoàn.</p>
              <p>• Hủy trong vòng 14 ngày hoặc No-show: Tính 100% tổng tiền đặt phòng cả giai đoạn.</p>
            </div>
          )}

          {page === 3 && (
            <div>
              <div className={styles.sectionTitle}>
                V. ĐIỀU KHOẢN BẢO MẬT GIÁ (CONFIDENTIALITY AGREEMENT)
              </div>
              <p>Bảng giá trong phụ lục này là mức giá ưu đãi mật dành riêng cho ERP Travel. Đại lý cam kết không tiết lộ giá NET trực tiếp cho khách hàng lẻ dưới mọi hình thức, chỉ được công bố dưới dạng trọn gói Tour hoặc gói combo kèm dịch vụ.</p>

              <div className={styles.sectionTitle}>
                VI. HIỆU LỰC HỢP ĐỒNG
              </div>
              <p>Bảng giá này có hiệu lực kể từ ngày ký đến hết thời gian kết thúc mùa cao điểm năm 2026. Mọi điều chỉnh phải được lập thành văn bản bổ sung có xác nhận của cả hai bên.</p>

              <div style={{ marginTop: 40, textAlign: 'center', color: '#888', fontSize: 11 }}>
                — Hết tài liệu gốc đính kèm (Trang 3/3) —
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
