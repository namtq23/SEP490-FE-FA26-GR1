import { useState } from 'react';
import styles from './RuleDefinitionGuide.module.css';

interface AdjustmentDef {
  id: string;
  category: 'surcharge' | 'discount' | 'foc' | 'markup' | 'min_stay';
  code: string;
  name: string;
  symbol: string;
  basis: string;
  benchmark: string;
  priority: string;
  example: string;
  governance: string;
}

interface ConditionDef {
  id: string;
  code: string;
  name: string;
  operators: string[];
  unit: string;
  benchmark: string;
  engineTrigger: string;
  governance: string;
}

const ADJUSTMENT_DEFINITIONS: AdjustmentDef[] = [
  {
    id: 'adj-surcharge-pct',
    category: 'surcharge',
    code: 'percentage_surcharge',
    name: 'Phụ thu theo tỷ lệ % (Percentage Surcharge)',
    symbol: '+X% / đêm',
    basis: 'Giá hợp đồng NET theo từng đêm lưu trú',
    benchmark: '+10% ~ +25%',
    priority: 'Bước 1',
    example: 'Cộng thêm +15% vào đêm Thứ 6 và Thứ 7 tại các Resort 4★ & 5★ ven biển Đà Nẵng, Phú Quốc.',
    governance: 'Cộng trực tiếp vào đêm lưu trú đủ điều kiện trước khi tính chiết khấu hoặc áp dụng tỷ lệ markup.',
  },
  {
    id: 'adj-discount-pct',
    category: 'discount',
    code: 'percentage_discount',
    name: 'Chiết khấu theo tỷ lệ % (Percentage Discount)',
    symbol: '-X% tổng phòng',
    basis: 'Tổng hóa đơn tiền phòng NET hoặc Đơn giá phòng',
    benchmark: '-5% ~ -15%',
    priority: 'Bước 2',
    example: 'Giảm trực tiếp -10% tổng tiền phòng cho đoàn từ 20 phòng trở lên trong mùa thấp điểm Thu Đông.',
    governance: 'Trừ trực tiếp trên tổng giá phòng sau phụ thu; không gộp với flash-sale trừ khi Manager phê duyệt.',
  },
  {
    id: 'adj-fixed-surcharge',
    category: 'surcharge',
    code: 'fixed_surcharge',
    name: 'Phụ thu tiền mặt cố định (Fixed Amount Surcharge)',
    symbol: '+X VNĐ/phòng/đêm',
    basis: 'Số phòng thực tế × Số đêm diễn ra sự kiện',
    benchmark: '300.000 ~ 1.500.000 đ',
    priority: 'Bước 1',
    example: 'Phụ thu cố định +800.000 VNĐ/phòng/đêm trong các đêm bắn pháo hoa quốc tế DIFF Đà Nẵng.',
    governance: 'Bắt buộc đối soát với phụ lục hợp đồng sự kiện từ phía khách sạn trước khi đưa vào bảng giá bán.',
  },
  {
    id: 'adj-foc',
    category: 'foc',
    code: 'foc_room',
    name: 'Chính sách phòng FOC Trưởng đoàn (Free of Charge)',
    symbol: '15+1 hoặc 20+1 FOC',
    basis: 'Số lượng khách người lớn trả tiền đầy đủ (Paid Pax)',
    benchmark: '15+1 (Tối đa 02 phòng/đoàn)',
    priority: 'Bước 3',
    example: 'Cứ mỗi 15 khách người lớn trả tiền đủ, khách sạn cung cấp miễn phí 01 phòng Standard cho HDV.',
    governance: 'Giảm trừ chi phí phòng của HDV/Tour Leader trong bài toán giá tour trọn gói; không quy đổi ra tiền mặt.',
  },
  {
    id: 'adj-upgrade',
    category: 'foc',
    code: 'free_upgrade',
    name: 'Miễn phí nâng hạng phòng VIP (Complimentary Upgrade)',
    symbol: 'Upgrade Standard → Suite',
    basis: 'Hạng phòng cơ bản trong Allotment cam kết',
    benchmark: '1 ~ 2 phòng / đoàn lớn',
    priority: 'Bước 3',
    example: 'Miễn phí nâng hạng 02 phòng lên Premier Ocean View cho đoàn khách từ 30 khách trở lên.',
    governance: 'Giữ nguyên đơn giá phòng tiêu chuẩn nhưng xuất voucher hạng cao hơn; cần kiểm tra allotment trước 7 ngày.',
  },
  {
    id: 'adj-markup',
    category: 'markup',
    code: 'markup_margin',
    name: 'Định mức Markup Lợi nhuận (Profit Margin Target)',
    symbol: '+X% Markup Margin',
    basis: 'Tổng toàn bộ chi phí NET dịch vụ tour (Khách sạn + Xe + Vé + Ăn)',
    benchmark: 'Sàn tối thiểu +10% ~ +18%',
    priority: 'Bước 4 (Bước cuối)',
    example: 'Thị trường Âu - Mỹ áp dụng markup tối thiểu +16%; thị trường nội địa áp dụng +12%.',
    governance: 'Hệ thống tự động khóa không cho Seller xuất báo giá nếu biên lợi nhuận thấp hơn sàn quy định (Hard Floor).',
  },
];

const CONDITION_DEFINITIONS: ConditionDef[] = [
  {
    id: 'cond-stay-day',
    code: 'stay_day',
    name: 'Ngày lưu trú trong tuần (Stay Days / Weekend)',
    operators: ['in', '=='],
    unit: 'Thứ trong tuần (T2 - CN)',
    benchmark: 'Thứ Sáu, Thứ Bảy (T6, T7)',
    engineTrigger: 'Hệ thống quét từng đêm lưu trú trong lịch trình tour; nếu đêm nào rơi vào T6 hoặc T7 thì tự động áp dụng công thức phụ thu cuối tuần.',
    governance: 'Manager có thể kích hoạt thêm đêm Chủ Nhật đối với các resort phục vụ khách gia đình hoặc nghỉ dưỡng cuối tuần.',
  },
  {
    id: 'cond-group-size',
    code: 'group_size',
    name: 'Quy mô đoàn khách (Group Pax Size)',
    operators: ['>=', '>', 'between'],
    unit: 'Khách người lớn (Paid Pax)',
    benchmark: '>= 15 khách (FOC), >= 30 khách (Đoàn lớn)',
    engineTrigger: 'Tự động đọc trường số lượng khách người lớn trong form Báo giá; khi đạt ngưỡng >= 15 sẽ kích hoạt chế độ FOC HDV.',
    governance: 'Thiết lập hạn mức lũy tiến: đoàn 15-29 khách tặng 1 phòng FOC; đoàn từ 30 khách trở lên tặng tối đa 2 phòng FOC.',
  },
  {
    id: 'cond-early-bird',
    code: 'early_bird',
    name: 'Đặt dịch vụ sớm (Early-Bird Booking)',
    operators: ['>=', '>'],
    unit: 'Ngày trước ngày check-in',
    benchmark: '>= 45 ngày hoặc >= 60 ngày',
    engineTrigger: 'Hệ thống tính khoảng cách giữa ngày Seller tạo báo giá chốt cọc và ngày khởi hành tour; tự động trừ % chiết khấu sớm.',
    governance: 'Kèm theo điều kiện thanh toán cọc tối thiểu 50% trong vòng 7 ngày để giữ được mức chiết khấu early-bird.',
  },
  {
    id: 'cond-min-nights',
    code: 'min_nights',
    name: 'Số đêm lưu trú tối thiểu (Minimum Stay Requirement)',
    operators: ['>=', '=='],
    unit: 'Số đêm liên tiếp',
    benchmark: '>= 2 đêm (Mùa hè ven biển)',
    engineTrigger: 'Nếu booking có dính đêm Thứ Bảy mùa hè mà số đêm lưu trú < 2 đêm, hệ thống cảnh báo vi phạm quy chế và chặn xuất báo giá.',
    governance: 'Chỉ có Manager mới có quyền cấp ngoại lệ (Exception) cho phép bán lẻ 1 đêm Thứ Bảy kèm phụ thu tăng cường.',
  },
  {
    id: 'cond-volume',
    code: 'booking_volume',
    name: 'Số lượng phòng đặt đồng thời (Booking Volume)',
    operators: ['>=', '>'],
    unit: 'Số phòng cùng booking',
    benchmark: '>= 20 phòng / booking',
    engineTrigger: 'Tổng số phòng trong booking tour >= 20 phòng sẽ tự động kích hoạt mức chiết khấu khối lượng mùa thấp điểm để kích cầu.',
    governance: 'Manager cần kiểm tra đối soát quỹ phòng (Allotment) với khách sạn đối tác trước khi ký duyệt hợp đồng đoàn lớn.',
  },
  {
    id: 'cond-event',
    code: 'special_event',
    name: 'Sự kiện & Lễ hội đặc biệt (Special Events & Festival)',
    operators: ['in', '=='],
    unit: 'Lịch sự kiện địa phương',
    benchmark: 'Lễ hội Pháo hoa DIFF, Festival Huế, Countdown',
    engineTrigger: 'Quét lịch sự kiện đã cấu hình trong hệ thống; tự động cộng mức phụ thu cố định và bắt buộc phụ thu tiệc Gala Dinner.',
    governance: 'Manager chủ động cập nhật danh mục ngày diễn ra sự kiện hàng năm theo thông báo chính thức từ Ban tổ chức.',
  },
];

const CALCULATION_PIPELINE = [
  {
    step: 'Bước 1',
    name: 'Giá NET Hợp Đồng Gốc',
    formula: 'Base Contract NET',
    desc: 'Đơn giá phòng tiêu chuẩn theo hợp đồng đại lý đã ký kết với khách sạn.',
  },
  {
    step: 'Bước 2',
    name: 'Phụ Thu Cuối Tuần / Sự Kiện',
    formula: '+15% hoặc +800.000đ/đêm',
    desc: 'Tự động kích hoạt khi đêm lưu trú rơi vào Thứ Sáu, Thứ Bảy hoặc lễ hội.',
  },
  {
    step: 'Bước 3',
    name: 'Chiết Khấu Đặt Sớm / Đoàn Lớn',
    formula: '-10% Tiền phòng',
    desc: 'Áp dụng giảm trừ khi đặt trước >= 45 ngày hoặc đoàn >= 20 phòng.',
  },
  {
    step: 'Bước 4',
    name: 'Khấu Trừ Phòng FOC HDV',
    formula: '15+1 Phòng Miễn Phí',
    desc: 'Trừ chi phí 01 phòng của Trưởng đoàn / Hướng dẫn viên ra khỏi giá tour.',
  },
  {
    step: 'Bước 5',
    name: 'Biên Độ Markup Lợi Nhuận',
    formula: '+16% Markup Margin',
    desc: 'Cộng biên lợi nhuận sàn quy định theo phân khúc thị trường khách hàng.',
  },
  {
    step: 'Bước 6',
    name: 'Giá Bán Báo Giá Tour Cuối',
    formula: 'Selling Price = NET / (1 - Markup)',
    desc: 'Giá hoàn chỉnh xuất phiếu báo giá chính thức cho khách hàng.',
  },
];

export function RuleDefinitionGuide() {
  const [activeTab, setActiveTab] = useState<'adjustments' | 'conditions' | 'pipeline'>('adjustments');

  const getCategoryBadge = (cat: AdjustmentDef['category']) => {
    switch (cat) {
      case 'surcharge':
        return <span className={`${styles.typeBadge} ${styles.badgeSurcharge}`}>⚡ Phụ thu</span>;
      case 'discount':
        return <span className={`${styles.typeBadge} ${styles.badgeDiscount}`}>🏷️ Chiết khấu</span>;
      case 'foc':
        return <span className={`${styles.typeBadge} ${styles.badgeFoc}`}>🎁 FOC & Upgrade</span>;
      case 'markup':
        return <span className={`${styles.typeBadge} ${styles.badgeMarkup}`}>📈 Markup</span>;
      case 'min_stay':
        return <span className={`${styles.typeBadge} ${styles.badgeMinStay}`}>📅 Đêm tối thiểu</span>;
    }
  };

  return (
    <div className={styles.guideWrapper}>
      {/* Header bar */}
      <div className={styles.header}>
        <div className={styles.titleArea}>
          <div className={styles.title}>
            <span>📖</span>
            <span>Từ điển Quy Chuẩn Định Nghĩa Mức Điều Chỉnh &amp; Điều Kiện Định Giá</span>
            <span className={styles.badgeHeader}>Manager Reference</span>
          </div>
          <p className={styles.subtitle}>
            Bảng quy chuẩn danh mục các công thức điều chỉnh giá và điều kiện kích hoạt tự động. Hỗ trợ <strong>Manager</strong> kiểm soát chặt chẽ biên lợi nhuận, chuẩn hóa điều kiện và ngăn ngừa sai lệch khi nhân viên kinh doanh (Seller) lập báo giá tour.
          </p>
        </div>

        <div className={styles.tabControls}>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'adjustments' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('adjustments')}
          >
            <span>💰 Mức điều chỉnh ({ADJUSTMENT_DEFINITIONS.length})</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'conditions' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('conditions')}
          >
            <span>⚙️ Điều kiện kích hoạt ({CONDITION_DEFINITIONS.length})</span>
          </button>
          <button
            type="button"
            className={`${styles.tabBtn} ${activeTab === 'pipeline' ? styles.tabBtnActive : ''}`}
            onClick={() => setActiveTab('pipeline')}
          >
            <span>🔄 Quy trình tính giá (Pipeline)</span>
          </button>
        </div>
      </div>

      {/* Visual Pipeline Flow */}
      <div className={styles.pipelineContainer}>
        <div className={styles.pipelineTitle}>
          <span>⚡</span>
          <span>Thứ tự Thực thi Tự động khi Hệ thống Tính Giá Tour (Pricing Pipeline):</span>
        </div>
        <div className={styles.pipelineSteps}>
          {CALCULATION_PIPELINE.map((p, idx) => (
            <div key={p.step} className={styles.stepCard}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className={styles.stepNumber}>{p.step}</span>
                <span style={{ fontSize: '10px', color: 'var(--color-muted)' }}>#{idx + 1}</span>
              </div>
              <span className={styles.stepName}>{p.name}</span>
              <span className={styles.stepFormula}>{p.formula}</span>
              <span className={styles.stepDesc}>{p.desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Tab 1: Mức điều chỉnh */}
      {activeTab === 'adjustments' && (
        <div className={styles.tableContainer}>
          <table className={styles.guideTable}>
            <thead>
              <tr>
                <th style={{ width: '22%' }}>Loại mức điều chỉnh</th>
                <th style={{ width: '16%' }}>Công thức &amp; Ký hiệu</th>
                <th style={{ width: '20%' }}>Căn cứ tính giá (Calculation Basis)</th>
                <th style={{ width: '14%' }}>Khung chuẩn Manager</th>
                <th style={{ width: '10%' }}>Thứ tự</th>
                <th style={{ width: '18%' }}>Quy tắc kiểm soát &amp; Ví dụ</th>
              </tr>
            </thead>
            <tbody>
              {ADJUSTMENT_DEFINITIONS.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div>
                      {getCategoryBadge(row.category)}
                      <div style={{ fontWeight: 600, color: 'var(--color-ink)', marginTop: '4px' }}>
                        {row.name}
                      </div>
                      <span className={styles.codeSlug}>{row.code}</span>
                    </div>
                  </td>
                  <td>
                    <span className={styles.formulaText}>{row.symbol}</span>
                  </td>
                  <td>
                    <span className={styles.basisText}>📌 {row.basis}</span>
                  </td>
                  <td>
                    <span className={styles.benchmarkBadge}>{row.benchmark}</span>
                  </td>
                  <td>
                    <span className={styles.priorityBadge}>{row.priority}</span>
                  </td>
                  <td>
                    <div className={styles.exampleBox}>
                      <div>{row.example}</div>
                      <div className={styles.governanceNote}>
                        <span>🛡️</span>
                        <span>{row.governance}</span>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Điều kiện kích hoạt */}
      {activeTab === 'conditions' && (
        <div className={styles.tableContainer}>
          <table className={styles.guideTable}>
            <thead>
              <tr>
                <th style={{ width: '22%' }}>Tiêu chí điều kiện</th>
                <th style={{ width: '14%' }}>Toán tử hỗ trợ</th>
                <th style={{ width: '16%' }}>Đơn vị đo lường</th>
                <th style={{ width: '16%' }}>Ngưỡng chuẩn quy định</th>
                <th style={{ width: '32%' }}>Cơ chế kích hoạt tự động &amp; Kiểm duyệt Manager</th>
              </tr>
            </thead>
            <tbody>
              {CONDITION_DEFINITIONS.map((row) => (
                <tr key={row.id}>
                  <td>
                    <div>
                      <strong style={{ color: 'var(--color-ink)', fontSize: '12px' }}>{row.name}</strong>
                      <span className={styles.codeSlug}>{row.code}</span>
                    </div>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: '3px', flexWrap: 'wrap' }}>
                      {row.operators.map((op) => (
                        <span key={op} className={styles.operatorBadge}>
                          {op}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td>
                    <span style={{ fontFamily: 'var(--font-mono)', color: 'var(--color-ink)' }}>{row.unit}</span>
                  </td>
                  <td>
                    <span className={styles.benchmarkBadge}>{row.benchmark}</span>
                  </td>
                  <td>
                    <div className={styles.exampleBox}>
                      <div>⚡ <strong>Tự động:</strong> {row.engineTrigger}</div>
                      <div className={styles.governanceNote}>
                        <span>🛡️</span>
                        <span><strong>Kiểm duyệt:</strong> {row.governance}</span>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Pipeline chi tiết */}
      {activeTab === 'pipeline' && (
        <div style={{ padding: 'var(--space-4) var(--space-5)' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div style={{ fontSize: 'var(--text-sm)', color: 'var(--color-ink)', lineHeight: 1.6 }}>
              <strong>📌 Nguyên lý Hoạt động của Pricing Calculation Engine trong Báo giá Tour:</strong>
              <p style={{ margin: '4px 0 0 0', color: 'var(--color-ink-soft)' }}>
                Khi nhân viên kinh doanh (Seller) chọn khách sạn, nhập số lượng khách, số đêm và ngày khởi hành tour, hệ thống tự động đối chiếu với danh mục <strong>Quy tắc giá (Price Rules)</strong> và <strong>Ngoại lệ đối tác (Price Exceptions)</strong> theo thứ tự ưu tiên:
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-3)' }}>
              <div style={{ padding: 'var(--space-3)', backgroundColor: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-line)' }}>
                <strong style={{ color: 'var(--color-primary)' }}>1. Phạm vi áp dụng đa chiều</strong>
                <p style={{ fontSize: '11px', color: 'var(--color-ink-soft)', marginTop: '4px' }}>
                  Hệ thống kiểm tra 4 chiều: <code>Hạng sao</code> × <code>Phân khúc quốc tịch</code> × <code>Mùa du lịch</code> × <code>Điểm đến</code>. Chỉ các quy tắc thỏa mãn cả 4 chiều mới được nạp vào engine.
                </p>
              </div>

              <div style={{ padding: 'var(--space-3)', backgroundColor: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-line)' }}>
                <strong style={{ color: 'var(--color-warning)' }}>2. Ưu tiên Ngoại lệ đối tác (Exceptions)</strong>
                <p style={{ fontSize: '11px', color: 'var(--color-ink-soft)', marginTop: '4px' }}>
                  Nếu khách sạn có hợp đồng biệt lệ riêng (ví dụ chiết khấu riêng hoặc phụ thu pháo hoa), mức điều chỉnh của Biệt lệ sẽ ghi đè lên Quy tắc chuẩn của toàn hệ thống.
                </p>
              </div>

              <div style={{ padding: 'var(--space-3)', backgroundColor: 'var(--color-surface-2)', borderRadius: 'var(--radius-sm)', border: '1px solid var(--color-line)' }}>
                <strong style={{ color: 'var(--color-danger)' }}>3. Khóa sàn biên độ (Hard Floor Protection)</strong>
                <p style={{ fontSize: '11px', color: 'var(--color-ink-soft)', marginTop: '4px' }}>
                  Nếu tỷ lệ lợi nhuận của báo giá tour thấp hơn sàn quy định (ví dụ dưới 10%), hệ thống bắt buộc gửi yêu cầu phê duyệt tới <strong>Manager</strong> trước khi được xuất file gửi khách.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer bar */}
      <div className={styles.footer}>
        <div className={styles.footerLeft}>
          <span>💡 <strong>Mẹo quản trị cho Manager:</strong> Khi tạo quy tắc mới, hãy dựa vào bảng quy chuẩn trên để chọn đúng <em>Loại điều kiện</em> và <em>Căn cứ tính giá</em>.</span>
        </div>
        <div className={styles.footerHint}>
          Cập nhật lần cuối: 2026-09-25 • Hệ thống ERP BBK Travel
        </div>
      </div>
    </div>
  );
}
