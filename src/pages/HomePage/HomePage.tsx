import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, Badge, Modal, Field } from '@/components';
import { USE_MOCK } from '@/services/config';
import styles from './HomePage.module.css';

export function HomePage() {
  const navigate = useNavigate();
  const [showDemoModal, setShowDemoModal] = useState(false);
  const [demoInput, setDemoInput] = useState('');

  return (
    <div className={styles.home}>
      <header className={styles.hero}>
        <div className={styles.heroBadge}>
          <Badge variant="success">Base Code Sẵn Sàng</Badge>
          <Badge variant="primary">{USE_MOCK ? 'Mock Layer Active' : 'Real API'}</Badge>
        </div>
        <h1 className={styles.title}>Hệ thống Số hoá Báo giá Tour</h1>
        <p className={styles.desc}>
          Nền tảng quản lý bảng giá đa chiều, định giá dịch vụ du lịch (Khách sạn, Nhà hàng, Cảnh điểm, Xe)
          và tự động hoá quy trình tính toán báo giá tour.
        </p>
      </header>

      <div className={styles.grid}>
        <div className={styles.card}>
          <div className={styles.cardIcon}>🏨</div>
          <h2 className={styles.cardTitle}>Module Lưu trú (Khách sạn)</h2>
          <p className={styles.cardDesc}>
            Quản lý khách sạn, cấu hình hạng phòng và nhập ma trận bảng giá đa chiều theo Mùa × Quốc tịch × Loại giá.
          </p>
          <div className={styles.cardAction}>
            <Button variant="primary" size="sm" onClick={() => navigate('/hotels')}>
              Quản lý khách sạn →
            </Button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>🤝</div>
          <h2 className={styles.cardTitle}>Đối tác Dịch vụ Du lịch</h2>
          <p className={styles.cardDesc}>
            Quản lý nhà cung cấp Nhà hàng, Xe vận chuyển, Vé cảnh điểm, HDV, hợp đồng đại lý và đơn giá Net.
          </p>
          <div className={styles.cardAction}>
            <Button variant="primary" size="sm" onClick={() => navigate('/partners')}>
              Quản lý đối tác →
            </Button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>📊</div>
          <h2 className={styles.cardTitle}>Trung tâm Điều hành Manager</h2>
          <p className={styles.cardDesc}>
            Bảng điều khiển dành riêng cho Manager Lưu trú & Định giá: Giám sát hàng đợi duyệt, sức khỏe quy tắc, độ phủ mùa và đối tác.
          </p>
          <div className={styles.cardAction}>
            <Button variant="primary" size="sm" onClick={() => navigate('/manager/dashboard')}>
              Vào bảng điều khiển Manager →
            </Button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>🗓</div>
          <h2 className={styles.cardTitle}>Quản lý Mùa Du lịch &amp; Danh mục</h2>
          <p className={styles.cardDesc}>
            Thiết lập chu kỳ mùa giá (Cao điểm / Thấp điểm / Lễ Tết), độ phủ giá khách sạn và phân khúc quốc tịch dùng chung.
          </p>
          <div className={styles.cardAction}>
            <Button variant="primary" size="sm" onClick={() => navigate('/admin/seasons')}>
              Quản lý mùa du lịch →
            </Button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>✅</div>
          <h2 className={styles.cardTitle}>Phê duyệt Bảng giá</h2>
          <p className={styles.cardDesc}>
            Manager duyệt bảng giá do Staff nhập đối chiếu song song với tài liệu hợp đồng PDF gốc.
          </p>
          <div className={styles.cardAction}>
            <Button variant="primary" size="sm" onClick={() => navigate('/approval')}>
              Vào hàng đợi duyệt →
            </Button>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardIcon}>💼</div>
          <h2 className={styles.cardTitle}>Tính toán Báo giá Tour</h2>
          <p className={styles.cardDesc}>
            Tra cứu giá hợp lệ, tự động tính tổng theo quy mô đoàn (Pax), áp dụng Markup và xuất file báo giá.
          </p>
          <div className={styles.cardAction}>
            <Badge variant="info">Dành cho Seller</Badge>
          </div>
        </div>
      </div>

      <section className={styles.architectureBox}>
        <h3 className={styles.archTitle}>💡 Nguyên tắc kiến trúc đang áp dụng:</h3>
        <ul className={styles.archList}>
          <li>
            <strong>UI-First & Mock-First:</strong> Mọi màn hình chạy ngay với mock data, không bị phụ thuộc tiến độ backend.
          </li>
          <li>
            <strong>Seam Mock ↔ API:</strong> Gọi qua Service Interface độc lập. Khi có backend thật, chỉ cần tắt cờ <code>USE_MOCK</code>.
          </li>
          <li>
            <strong>CSS Modules & Design Tokens:</strong> Không xung đột style giữa các thành viên trong nhóm đồ án.
          </li>
        </ul>
      </section>

      {showDemoModal && (
        <Modal
          title="Thử nghiệm UI Primitives"
          onClose={() => setShowDemoModal(false)}
        >
          <p>Đây là popup mẫu chứng minh primitive <code>Modal</code> và <code>Field</code> hoạt động chính xác.</p>
          <Field
            label="Nhập thử văn bản"
            placeholder="Ví dụ: Khách sạn Mường Thanh..."
            value={demoInput}
            onChange={setDemoInput}
            hint="Dữ liệu được cập nhật ngay lập tức"
          />
          <Modal.Footer>
            <Button variant="ghost" onClick={() => setShowDemoModal(false)}>
              Đóng
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                alert(`Đã lưu thử: ${demoInput || '(trống)'}`);
                setShowDemoModal(false);
              }}
            >
              Xác nhận
            </Button>
          </Modal.Footer>
        </Modal>
      )}
    </div>
  );
}
