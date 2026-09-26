import { useState, useMemo } from 'react';
import type {
  StarRating,
  RoomCategory,
  MatchedRuleExecution,
} from '../../services/rule.types';
import { ROOM_CATEGORY_LABELS } from '../../services/rule.types';
import styles from './PricingSimulator.module.css';

type DayOfWeek = 'T2' | 'T3' | 'T4' | 'T5' | 'T6' | 'T7' | 'CN';
const DAYS_OF_WEEK: DayOfWeek[] = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

interface PresetScenario {
  id: string;
  name: string;
  hotelName: string;
  starRating: StarRating;
  roomCategory: RoomCategory;
  baseNetRateVnd: number;
  stayDays: DayOfWeek[];
  nights: number;
  rooms: number;
  pax: number;
  marketSegment: string;
  seasonName: string;
}

const PRESET_SCENARIOS: PresetScenario[] = [
  {
    id: 'scen-1',
    name: 'Đoàn Inbound TUI Germany 5N4Đ (Furama 5★ - Deluxe - Cuối tuần - 20 Pax)',
    hotelName: 'Furama Resort Danang',
    starRating: 5,
    roomCategory: 'deluxe',
    baseNetRateVnd: 2600000,
    stayDays: ['T6', 'T7'],
    nights: 2,
    rooms: 10,
    pax: 20,
    marketSegment: 'Âu - Mỹ (Inbound Long-haul)',
    seasonName: 'Mùa Cao Điểm Hè 2026',
  },
  {
    id: 'scen-2',
    name: 'Hội nghị Khách hàng FPT Software (Novotel 5★ - Suite - Đêm Thứ Bảy - 35 Pax)',
    hotelName: 'Novotel Danang Han River',
    starRating: 5,
    roomCategory: 'suite',
    baseNetRateVnd: 3200000,
    stayDays: ['T7'],
    nights: 1,
    rooms: 18,
    pax: 35,
    marketSegment: 'Nội địa & Đông Nam Á',
    seasonName: 'Mùa Cao Điểm Hè 2026',
  },
  {
    id: 'scen-3',
    name: 'Đoàn Gia đình Caravan (Khách sạn 4★ Biển - Superior - Ngày thường - 12 Pax)',
    hotelName: 'Grand Sea Hotel Da Nang',
    starRating: 4,
    roomCategory: 'superior',
    baseNetRateVnd: 1200000,
    stayDays: ['T2', 'T3', 'T4'],
    nights: 3,
    rooms: 6,
    pax: 12,
    marketSegment: 'Nội địa & Đông Nam Á',
    seasonName: 'Mùa Thấp Điểm Thu Đông 2026',
  },
];

export function PricingSimulator() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>('scen-1');

  // Input states
  const [hotelName, setHotelName] = useState<string>('Furama Resort Danang');
  const [starRating, setStarRating] = useState<StarRating>(5);
  const [roomCategory, setRoomCategory] = useState<RoomCategory>('deluxe');
  const [baseNetRate, setBaseNetRate] = useState<number>(2600000);
  const [stayDays, setStayDays] = useState<DayOfWeek[]>(['T6', 'T7']);
  const [nights, setNights] = useState<number>(2);
  const [rooms, setRooms] = useState<number>(10);
  const [pax, setPax] = useState<number>(20);
  const [marketSegment, setMarketSegment] = useState<string>('Âu - Mỹ (Inbound Long-haul)');

  const handleApplyPreset = (presetId: string) => {
    setSelectedPresetId(presetId);
    const p = PRESET_SCENARIOS.find((item) => item.id === presetId);
    if (!p) return;
    setHotelName(p.hotelName);
    setStarRating(p.starRating);
    setRoomCategory(p.roomCategory);
    setBaseNetRate(p.baseNetRateVnd);
    setStayDays(p.stayDays);
    setNights(p.nights);
    setRooms(p.rooms);
    setPax(p.pax);
    setMarketSegment(p.marketSegment);
  };

  const toggleDay = (d: DayOfWeek) => {
    setStayDays((prev) =>
      prev.includes(d) ? (prev.length > 1 ? prev.filter((item) => item !== d) : prev) : [...prev, d]
    );
  };

  // Động cơ tính toán khớp tự động (Auto-matching logic)
  const simulation = useMemo(() => {
    const originalRoomTotal = baseNetRate * nights * rooms;
    const matchedRules: MatchedRuleExecution[] = [];

    let currentNightRate = baseNetRate;
    let finalRoomTotal = originalRoomTotal;
    let focCount = 0;
    let markupPercent = 12.0;

    // Rule 1: Phụ thu cuối tuần 4★ & 5★ với hạng phòng Deluxe, Suite, Villa
    const hasWeekend = stayDays.includes('T6') || stayDays.includes('T7');
    const isLuxuryStar = starRating === 4 || starRating === 5;
    const isTargetRoom = ['deluxe', 'suite', 'villa', 'all'].includes(roomCategory);

    if (hasWeekend && isLuxuryStar && isTargetRoom) {
      const surchargeRate = 0.15;
      const newRate = baseNetRate * (1 + surchargeRate);
      const impact = (newRate - baseNetRate) * nights * rooms;
      currentNightRate = newRate;
      finalRoomTotal += impact;

      matchedRules.push({
        ruleId: 'r-1',
        ruleCode: 'RULE-SURCHARGE-WEEKEND-5S',
        ruleName: 'Phụ thu cuối tuần Khách sạn 4★ & 5★ (+15%)',
        category: 'surcharge',
        categoryLabel: '⚡ Phụ thu',
        matchReason: `Khách sạn ${starRating}★ • Hạng phòng ${ROOM_CATEGORY_LABELS[roomCategory]} • Đêm lưu trú rơi vào ${stayDays.filter((d) => d === 'T6' || d === 'T7').join(', ')}`,
        formulaDescription: 'P_final = P_base * (1 + 0.15)',
        appliedFormula: `${baseNetRate.toLocaleString('vi-VN')} đ × 1.15 = ${Math.round(newRate).toLocaleString('vi-VN')} đ/đêm`,
        impactAmountVnd: impact,
      });
    }

    // Rule 2: FOC Tour Leader (15+1)
    if (pax >= 15) {
      focCount = Math.min(2, Math.floor(pax / 15));
      matchedRules.push({
        ruleId: 'r-2',
        ruleCode: 'RULE-FOC-TOUR-LEADER-15',
        ruleName: 'Chính sách FOC Hướng dẫn viên (15+1)',
        category: 'foc',
        categoryLabel: '🎁 FOC Tour Leader',
        matchReason: `Quy mô đoàn ${pax} khách >= 15 khách thanh toán`,
        formulaDescription: 'FOC_rooms = Math.min(2, Math.floor(Pax / 15))',
        appliedFormula: `Tặng ${focCount} phòng FOC cho HDV (Không cộng vào hóa đơn tiền phòng khách)`,
        impactAmountVnd: 0,
        focRoomsGranted: focCount,
      });
    }

    // Rule 3: Markup thị trường
    if (marketSegment.includes('Âu - Mỹ')) {
      markupPercent = 16.0;
      matchedRules.push({
        ruleId: 'r-3',
        ruleCode: 'RULE-MARKUP-INBOUND-EUUS',
        ruleName: 'Định mức Markup thị trường Âu - Mỹ (Sàn tối thiểu 16%)',
        category: 'markup',
        categoryLabel: '📈 Markup lợi nhuận',
        matchReason: `Thị trường khách "${marketSegment}" • Khách sạn ${starRating}★`,
        formulaDescription: 'Selling_Price = Total_NET / (1 - 0.16)',
        appliedFormula: `Tự động áp dụng sàn Markup 16% (Ngăn chặn Seller chiết khấu dưới sàn)`,
        impactAmountVnd: 0,
      });
    }

    // Giá chào bán ước tính
    const estimatedTourNet = finalRoomTotal + 15000000; // Tiền phòng + vận chuyển xe + hướng dẫn
    const sellingPrice = estimatedTourNet / (1 - markupPercent / 100);

    return {
      originalRoomTotal,
      currentNightRate,
      finalRoomTotal,
      diffVnd: finalRoomTotal - originalRoomTotal,
      matchedRules,
      focCount,
      markupPercent,
      estimatedTourNet,
      sellingPrice,
    };
  }, [baseNetRate, nights, rooms, stayDays, starRating, roomCategory, pax, marketSegment]);

  return (
    <div className={styles.simulatorContainer}>
      <div className={styles.simulatorHeader}>
        <div className={styles.titleArea}>
          <div className={styles.title}>
            <span>🧪</span>
            <span>Động cơ Khớp &amp; Giả lập Định giá Tự động (Auto-Matching Pricing Simulator)</span>
            <span className={styles.badgeLive}>Realtime Engine Active</span>
          </div>
          <p className={styles.subtitle}>
            Trực quan hóa cách <strong>Hệ thống Định giá Tự động (Pricing Engine)</strong> quét các tiêu chí đa chiều (Hạng sao, Hạng phòng, Ngày lưu trú, Quy mô đoàn, Phân khúc) và áp dụng công thức toán học mà <strong>nhân viên Seller không cần phải tra cứu thủ công qua 100 quy tắc</strong>.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <label style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-ink-soft)' }}>
            Kịch bản mẫu:
          </label>
          <select
            className={styles.select}
            value={selectedPresetId}
            onChange={(e) => handleApplyPreset(e.target.value)}
          >
            {PRESET_SCENARIOS.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className={styles.mainGrid}>
        {/* Panel Trái: Cấu hình Báo giá Tour */}
        <div className={styles.configPanel}>
          <div className={styles.panelTitle}>
            <span>⚙️</span>
            <span>Thông số Đầu vào Báo giá Tour</span>
          </div>

          <div className={styles.inputGroup}>
            <label>Tên Khách sạn / Resort:</label>
            <input
              className={styles.textInput}
              value={hotelName}
              onChange={(e) => setHotelName(e.target.value)}
            />
          </div>

          <div className={styles.grid2}>
            <div className={styles.inputGroup}>
              <label>Hạng sao (Star Rating):</label>
              <select
                className={styles.select}
                value={starRating}
                onChange={(e) => setStarRating(Number(e.target.value) as StarRating)}
              >
                <option value={3}>3★ Tiêu chuẩn</option>
                <option value={4}>4★ Cao cấp</option>
                <option value={5}>5★ Sang trọng</option>
              </select>
            </div>

            <div className={styles.inputGroup}>
              <label>Hạng phòng (Room Category):</label>
              <select
                className={styles.select}
                value={roomCategory}
                onChange={(e) => setRoomCategory(e.target.value as RoomCategory)}
              >
                <option value="standard">Standard</option>
                <option value="superior">Superior</option>
                <option value="deluxe">Deluxe</option>
                <option value="suite">Suite / Executive</option>
                <option value="villa">Villa / Bungalow</option>
              </select>
            </div>
          </div>

          <div className={styles.inputGroup}>
            <label>Đơn giá Hợp đồng NET gốc (VND/đêm):</label>
            <input
              type="number"
              step="100000"
              className={styles.textInput}
              value={baseNetRate}
              onChange={(e) => setBaseNetRate(Number(e.target.value) || 0)}
            />
          </div>

          <div className={styles.inputGroup}>
            <label>Các đêm lưu trú trong lịch trình tour:</label>
            <div className={styles.daysToggleRow}>
              {DAYS_OF_WEEK.map((d) => (
                <button
                  type="button"
                  key={d}
                  className={`${styles.dayBtn} ${stayDays.includes(d) ? styles.dayBtnSelected : ''}`}
                  onClick={() => toggleDay(d)}
                >
                  {d}
                </button>
              ))}
            </div>
            <span style={{ fontSize: '10px', color: 'var(--color-ink-soft)', marginTop: 2 }}>
              {stayDays.includes('T6') || stayDays.includes('T7')
                ? '⚡ Đêm T6/T7 được phát hiện → Tự động kích hoạt phụ thu cuối tuần'
                : '○ Ngày trong tuần tiêu chuẩn'}
            </span>
          </div>

          <div className={styles.grid2}>
            <div className={styles.inputGroup}>
              <label>Số đêm (Nights):</label>
              <input
                type="number"
                min="1"
                className={styles.textInput}
                value={nights}
                onChange={(e) => setNights(Number(e.target.value) || 1)}
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Số phòng (Rooms):</label>
              <input
                type="number"
                min="1"
                className={styles.textInput}
                value={rooms}
                onChange={(e) => setRooms(Number(e.target.value) || 1)}
              />
            </div>
          </div>

          <div className={styles.grid2}>
            <div className={styles.inputGroup}>
              <label>Quy mô đoàn (Pax):</label>
              <input
                type="number"
                min="1"
                className={styles.textInput}
                value={pax}
                onChange={(e) => setPax(Number(e.target.value) || 1)}
              />
            </div>

            <div className={styles.inputGroup}>
              <label>Thị trường khách:</label>
              <select
                className={styles.select}
                value={marketSegment}
                onChange={(e) => setMarketSegment(e.target.value)}
              >
                <option value="Âu - Mỹ (Inbound Long-haul)">Âu - Mỹ (Inbound)</option>
                <option value="Đông Bắc Á (Hàn, Nhật, Đài)">Đông Bắc Á</option>
                <option value="Nội địa & Đông Nam Á">Nội địa &amp; Đông Nam Á</option>
              </select>
            </div>
          </div>
        </div>

        {/* Panel Phải: Kết quả Phân tích & Tự động thực thi */}
        <div className={styles.resultPanel}>
          {/* KPI Tóm tắt Kết quả */}
          <div className={styles.kpiSummaryRow}>
            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>Chi phí NET Hợp đồng gốc</span>
              <span className={styles.kpiValue}>
                {simulation.originalRoomTotal.toLocaleString('vi-VN')} đ
              </span>
              <span style={{ fontSize: '10px', color: 'var(--color-ink-soft)' }}>
                {baseNetRate.toLocaleString('vi-VN')}đ × {nights}đ × {rooms}p
              </span>
            </div>

            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>Tổng tiền phòng sau phụ thu</span>
              <span className={`${styles.kpiValue} ${styles.kpiValueSuccess}`}>
                {Math.round(simulation.finalRoomTotal).toLocaleString('vi-VN')} đ
              </span>
              <span style={{ fontSize: '10px', color: '#059669', fontWeight: 600 }}>
                {simulation.diffVnd > 0 ? `+${simulation.diffVnd.toLocaleString('vi-VN')} đ` : 'Không phụ thu'}
              </span>
            </div>

            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>Chính sách FOC Hướng dẫn viên</span>
              <span className={`${styles.kpiValue} ${styles.kpiValuePrimary}`}>
                {simulation.focCount > 0 ? `🎁 ${simulation.focCount} phòng FOC` : 'Không đạt 15 pax'}
              </span>
              <span style={{ fontSize: '10px', color: 'var(--color-ink-soft)' }}>
                Đoàn {pax} khách thanh toán
              </span>
            </div>

            <div className={styles.kpiCard}>
              <span className={styles.kpiLabel}>Sàn Markup Lợi nhuận</span>
              <span className={`${styles.kpiValue} ${styles.kpiValuePrimary}`}>
                {simulation.markupPercent}% Margin
              </span>
              <span style={{ fontSize: '10px', color: '#2563eb' }}>
                Giá bán: {Math.round(simulation.sellingPrice).toLocaleString('vi-VN')} đ
              </span>
            </div>
          </div>

          {/* Danh sách Quy tắc Khớp tự động */}
          <div className={styles.matchedRulesSection}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <strong style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink)' }}>
                🎯 Các Quy tắc Giá &amp; Công thức được Động cơ Tự động Khớp ({simulation.matchedRules.length} quy tắc):
              </strong>
              <span style={{ fontSize: '11px', color: '#047857', fontWeight: 600 }}>
                ✓ Seller không cần chọn thủ công
              </span>
            </div>

            <div className={styles.rulesList}>
              {simulation.matchedRules.length === 0 ? (
                <div style={{ padding: 'var(--space-3)', color: 'var(--color-ink-soft)', fontSize: 'var(--text-xs)' }}>
                  Không có quy tắc phụ thu hoặc chiết khấu đặc biệt nào được kích hoạt. Áp dụng giá hợp đồng tiêu chuẩn.
                </div>
              ) : (
                simulation.matchedRules.map((mr) => (
                  <div key={mr.ruleId} className={`${styles.ruleCard} ${styles.ruleCardMatched}`}>
                    <div className={styles.ruleCardHeader}>
                      <div className={styles.ruleNameRow}>
                        <span className={styles.matchBadge}>✓ Đã khớp</span>
                        <strong style={{ color: 'var(--color-ink)', fontSize: 'var(--text-xs)' }}>
                          {mr.ruleName}
                        </strong>
                        <code style={{ fontSize: '10px', color: 'var(--color-primary)' }}>
                          {mr.ruleCode}
                        </code>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: 600, color: 'var(--color-primary)' }}>
                        {mr.categoryLabel}
                      </span>
                    </div>

                    <div style={{ fontSize: '11px', color: 'var(--color-ink-soft)' }}>
                      📍 <strong>Lý do khớp tự động:</strong> {mr.matchReason}
                    </div>

                    <div className={styles.formulaLog}>
                      📐 <strong>Công thức thực thi:</strong> <code>{mr.formulaDescription}</code> →{' '}
                      <strong>{mr.appliedFormula}</strong>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pipeline các bước tự động tính toán */}
          <div className={styles.pipelineProgress}>
            <strong style={{ fontSize: '11px', color: 'var(--color-ink)' }}>
              ⚡ Dòng Chảy Thực Thi Tự Động của Pricing Pipeline:
            </strong>
            <div className={styles.stepLine}>
              <span className={styles.stepDot} />
              <span>
                <strong>Bước 1:</strong> Đọc giá NET hợp đồng phòng {ROOM_CATEGORY_LABELS[roomCategory]} ({baseNetRate.toLocaleString('vi-VN')} đ/đêm).
              </span>
            </div>
            <div className={styles.stepLine}>
              <span className={styles.stepDot} />
              <span>
                <strong>Bước 2:</strong> Quét các đêm lưu trú. Phát hiện {stayDays.filter((d) => d === 'T6' || d === 'T7').length} đêm cuối tuần → Áp dụng <code>P_final = P_base * (1 + 0.15)</code> thành {Math.round(simulation.currentNightRate).toLocaleString('vi-VN')} đ/đêm.
              </span>
            </div>
            <div className={styles.stepLine}>
              <span className={styles.stepDot} />
              <span>
                <strong>Bước 3:</strong> Kiểm tra quy mô đoàn {pax} khách → Cấp {simulation.focCount} phòng FOC cho Hướng dẫn viên.
              </span>
            </div>
            <div className={styles.stepLine}>
              <span className={styles.stepDot} />
              <span>
                <strong>Bước 4:</strong> Áp dụng định mức Markup {simulation.markupPercent}% sàn cho thị trường {marketSegment} → Đảm bảo an toàn biên lợi nhuận công ty.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
