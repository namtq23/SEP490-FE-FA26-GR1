import { useState, useMemo } from 'react';
import { Modal, Button, Field } from '@/components';
import type {
  PriceRule,
  CreatePriceRuleInput,
  RuleCategory,
  RuleTargetType,
  FormulaType,
  StarRating,
  RuleConditionType,
  RuleAdjustmentType,
} from '../../services/rule.types';
import styles from './RuleFormModal.module.css';

interface Props {
  initialRule?: PriceRule;
  onClose: () => void;
  onSaved: (input: CreatePriceRuleInput) => Promise<void>;
  loading?: boolean;
}

const AVAILABLE_STARS: StarRating[] = [3, 4, 5];
const AVAILABLE_SEGMENTS = [
  'Âu - Mỹ (Inbound Long-haul)',
  'Đông Bắc Á (Hàn, Nhật, Đài)',
  'Nội địa & Đông Nam Á',
  'Tất cả phân khúc',
];
const AVAILABLE_SEASONS = [
  'Mùa Cao Điểm Hè 2026',
  'Mùa Thấp Điểm Thu Đông',
  'Mùa Lễ Tết & Sự kiện',
  'Tất cả các mùa',
];
const AVAILABLE_DESTINATIONS = [
  'Đà Nẵng - Hội An',
  'Nha Trang - Cam Ranh',
  'Phú Quốc',
  'Sa Pa - Tây Bắc',
  'Hà Nội & Miền Bắc',
  'Toàn quốc',
];

export function RuleFormModal({
  initialRule,
  onClose,
  onSaved,
  loading = false,
}: Props) {
  // Cơ bản
  const [name, setName] = useState(initialRule?.name ?? '');
  const [category, setCategory] = useState<RuleCategory>(initialRule?.category ?? 'surcharge');
  const [targetType, setTargetType] = useState<RuleTargetType>(initialRule?.targetType ?? 'star_rating');

  // Phạm vi áp dụng đa chiều (Scope)
  const [selectedStars, setSelectedStars] = useState<StarRating[]>(
    initialRule?.applicableStarRatings ?? [4, 5]
  );
  const [selectedSegments, setSelectedSegments] = useState<string[]>(
    initialRule?.applicableMarketSegments ?? ['Tất cả phân khúc']
  );
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>(
    initialRule?.applicableSeasons ?? ['Mùa Cao Điểm Hè 2026']
  );
  const [selectedDestinations, setSelectedDestinations] = useState<string[]>(
    initialRule?.applicableDestinations ?? ['Đà Nẵng - Hội An', 'Nha Trang']
  );

  // Chuẩn hóa Điều kiện (Condition)
  const [conditionType, setConditionType] = useState<RuleConditionType>(
    initialRule?.condition?.type ?? 'stay_day'
  );
  const [conditionOperator, setConditionOperator] = useState<'>=' | '<=' | '==' | 'in'>(
    initialRule?.condition?.operator ?? 'in'
  );
  const [conditionVal, setConditionVal] = useState<string>(
    initialRule?.condition?.value !== undefined ? String(initialRule.condition.value) : 'T6, T7'
  );
  const [conditionUnit, setConditionUnit] = useState<string>(
    initialRule?.condition?.unit ?? 'đêm cuối tuần'
  );

  // Chuẩn hóa Mức điều chỉnh (Adjustment)
  const [adjType, setAdjType] = useState<RuleAdjustmentType>(
    initialRule?.adjustment?.type ?? 'percentage_surcharge'
  );
  const [adjValue, setAdjValue] = useState<string>(
    initialRule?.adjustment?.value !== undefined ? String(initialRule.adjustment.value) : '15'
  );
  const [adjUnit, setAdjUnit] = useState<string>(
    initialRule?.adjustment?.unit ?? '% / đêm phòng'
  );
  const [calculationBasis, setCalculationBasis] = useState<string>(
    initialRule?.adjustment?.calculationBasis ?? 'Giá hợp đồng NET'
  );

  // Diễn giải & Ví dụ
  const [description, setDescription] = useState(initialRule?.description ?? '');
  const [exampleCalculation, setExampleCalculation] = useState(initialRule?.exampleCalculation ?? '');

  // Toggle helpers
  const toggleStar = (star: StarRating) => {
    setSelectedStars((prev) =>
      prev.includes(star) ? (prev.length > 1 ? prev.filter((s) => s !== star) : prev) : [...prev, star]
    );
  };

  const toggleSegment = (seg: string) => {
    if (seg === 'Tất cả phân khúc') {
      setSelectedSegments(['Tất cả phân khúc']);
      return;
    }
    setSelectedSegments((prev) => {
      const filtered = prev.filter((s) => s !== 'Tất cả phân khúc');
      return filtered.includes(seg)
        ? filtered.length > 1
          ? filtered.filter((s) => s !== seg)
          : ['Tất cả phân khúc']
        : [...filtered, seg];
    });
  };

  const toggleSeason = (sn: string) => {
    if (sn === 'Tất cả các mùa') {
      setSelectedSeasons(['Tất cả các mùa']);
      return;
    }
    setSelectedSeasons((prev) => {
      const filtered = prev.filter((s) => s !== 'Tất cả các mùa');
      return filtered.includes(sn)
        ? filtered.length > 1
          ? filtered.filter((s) => s !== sn)
          : ['Tất cả các mùa']
        : [...filtered, sn];
    });
  };

  const toggleDestination = (dest: string) => {
    if (dest === 'Toàn quốc') {
      setSelectedDestinations(['Toàn quốc']);
      return;
    }
    setSelectedDestinations((prev) => {
      const filtered = prev.filter((d) => d !== 'Toàn quốc');
      return filtered.includes(dest)
        ? filtered.length > 1
          ? filtered.filter((d) => d !== dest)
          : ['Toàn quốc']
        : [...filtered, dest];
    });
  };

  // Tự động sinh chuỗi tóm tắt Scope
  const computedScopeSummary = useMemo(() => {
    const starStr = `Khách sạn ${selectedStars.sort().join('★, ')}★`;
    const segStr = selectedSegments.join(', ');
    const seasonStr = selectedSeasons.join(', ');
    return `${starStr} • ${segStr} • ${seasonStr}`;
  }, [selectedStars, selectedSegments, selectedSeasons]);

  // Tự động sinh diễn giải điều kiện
  const computedConditionDesc = useMemo(() => {
    switch (conditionType) {
      case 'stay_day':
        return `Áp dụng khi ngày lưu trú rơi vào: ${conditionVal} (${conditionUnit})`;
      case 'group_size':
        return `Đoàn khách đạt quy mô ${conditionOperator} ${conditionVal} ${conditionUnit}`;
      case 'early_bird':
        return `Đặt phòng trước ngày check-in ${conditionOperator} ${conditionVal} ${conditionUnit}`;
      case 'booking_volume':
        return `Số lượng phòng đặt cùng lúc ${conditionOperator} ${conditionVal} ${conditionUnit}`;
      case 'min_nights':
        return `Số đêm lưu trú tối thiểu ${conditionOperator} ${conditionVal} ${conditionUnit}`;
      case 'special_event':
        return `Sự kiện đặc biệt: ${conditionVal}`;
      case 'all_bookings':
        return 'Áp dụng cho toàn bộ booking thỏa mãn phạm vi';
      default:
        return `${conditionVal} (${conditionUnit})`;
    }
  }, [conditionType, conditionOperator, conditionVal, conditionUnit]);

  // Tự động sinh diễn giải mức điều chỉnh
  const computedAdjDesc = useMemo(() => {
    const num = parseFloat(adjValue) || 0;
    switch (adjType) {
      case 'percentage_surcharge':
        return `Phụ thu +${num}% tính trên ${calculationBasis}`;
      case 'percentage_discount':
        return `Chiết khấu -${num}% tính trên ${calculationBasis}`;
      case 'fixed_surcharge':
        return `Phụ thu cố định +${num.toLocaleString('vi-VN')} VNĐ tính trên ${calculationBasis}`;
      case 'fixed_discount':
        return `Giảm trừ cố định -${num.toLocaleString('vi-VN')} VNĐ tính trên ${calculationBasis}`;
      case 'foc_room':
        return `Tặng ${num} phòng FOC tính trên ${calculationBasis}`;
      case 'markup_margin':
        return `Áp dụng biên độ Markup +${num}% tính trên ${calculationBasis}`;
      default:
        return `${num} ${adjUnit} tính trên ${calculationBasis}`;
    }
  }, [adjType, adjValue, adjUnit, calculationBasis]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      alert('Vui lòng nhập tên quy tắc định giá');
      return;
    }
    const numVal = parseFloat(adjValue);
    if (isNaN(numVal)) {
      alert('Vui lòng nhập giá trị số cho mức điều chỉnh');
      return;
    }

    const formulaType: FormulaType =
      adjType === 'percentage_surcharge' || adjType === 'percentage_discount' || adjType === 'markup_margin'
        ? 'percentage'
        : adjType === 'fixed_surcharge' || adjType === 'fixed_discount'
        ? 'fixed_amount'
        : 'custom';

    await onSaved({
      name: name.trim(),
      category,
      targetType,
      applicableStarRatings: selectedStars,
      applicableMarketSegments: selectedSegments,
      applicableSeasons: selectedSeasons,
      applicableDestinations: selectedDestinations,
      scopeDescription: computedScopeSummary,
      condition: {
        type: conditionType,
        operator: conditionOperator,
        value: conditionVal,
        unit: conditionUnit,
        description: computedConditionDesc,
      },
      adjustment: {
        type: adjType,
        value: numVal,
        unit: adjUnit,
        calculationBasis,
        description: computedAdjDesc,
      },
      formulaType,
      value: numVal,
      unit: adjUnit,
      description: description.trim() || computedConditionDesc,
      exampleCalculation: exampleCalculation.trim() || `Căn cứ theo ${computedAdjDesc}`,
    });
  };

  return (
    <Modal
      title={initialRule ? 'Chỉnh sửa Quy tắc Giá' : 'Thêm mới Quy tắc Định giá Chuẩn'}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.form}>
        {/* Phần 1: Thông tin cơ bản */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>1️⃣</span>
            <span>Thông tin Nhận diện Quy tắc</span>
          </div>

          <Field
            label="Tên quy tắc định giá"
            required
            placeholder="Ví dụ: Quy tắc phụ thu cuối tuần khách sạn 4★ & 5★..."
            value={name}
            onChange={setName}
          />

          <div className={styles.row2}>
            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Phân loại quy tắc</label>
              <select
                className={styles.select}
                value={category}
                onChange={(e) => {
                  const cat = e.target.value as RuleCategory;
                  setCategory(cat);
                  if (cat === 'surcharge') {
                    setAdjType('percentage_surcharge');
                    setAdjUnit('% / đêm');
                  } else if (cat === 'discount') {
                    setAdjType('percentage_discount');
                    setAdjUnit('%');
                  } else if (cat === 'foc') {
                    setAdjType('foc_room');
                    setAdjUnit('phòng FOC');
                  } else if (cat === 'markup') {
                    setAdjType('markup_margin');
                    setAdjUnit('% trên giá NET');
                  }
                }}
              >
                <option value="surcharge">⚡ Phụ thu (Surcharge)</option>
                <option value="discount">🏷️ Chiết khấu / Giảm trừ (Discount)</option>
                <option value="foc">🎁 Chính sách FOC Hướng dẫn viên</option>
                <option value="markup">📈 Định mức Markup lợi nhuận</option>
                <option value="min_stay">📅 Số đêm lưu trú tối thiểu (Min Stay)</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Trọng tâm quản lý</label>
              <select
                className={styles.select}
                value={targetType}
                onChange={(e) => setTargetType(e.target.value as RuleTargetType)}
              >
                <option value="star_rating">Hạng sao khách sạn</option>
                <option value="season">Mùa du lịch</option>
                <option value="market_segment">Phân khúc thị trường khách</option>
                <option value="pax_scale">Quy mô đoàn khách (Pax)</option>
                <option value="all">Toàn bộ hệ thống</option>
              </select>
            </div>
          </div>
        </div>

        {/* Phần 2: Phạm vi áp dụng Đa chiều */}
        <div className={`${styles.section} ${styles.sectionHighlight}`}>
          <div className={styles.sectionTitle}>
            <span>2️⃣</span>
            <span>Phạm vi Áp dụng Đa chiều (Multi-dimensional Scope)</span>
          </div>

          {/* Hạng sao */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Hạng sao khách sạn:</label>
            <div className={styles.chipList}>
              {AVAILABLE_STARS.map((star) => (
                <button
                  type="button"
                  key={star}
                  className={`${styles.chip} ${selectedStars.includes(star) ? styles.chipSelected : ''}`}
                  onClick={() => toggleStar(star)}
                >
                  {star}★ Khách sạn
                </button>
              ))}
            </div>
          </div>

          {/* Phân khúc quốc tịch */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Phân khúc quốc tịch / Thị trường khách:</label>
            <div className={styles.chipList}>
              {AVAILABLE_SEGMENTS.map((seg) => (
                <button
                  type="button"
                  key={seg}
                  className={`${styles.chip} ${selectedSegments.includes(seg) ? styles.chipSelected : ''}`}
                  onClick={() => toggleSegment(seg)}
                >
                  {seg}
                </button>
              ))}
            </div>
          </div>

          {/* Mùa du lịch */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Mùa du lịch áp dụng:</label>
            <div className={styles.chipList}>
              {AVAILABLE_SEASONS.map((sn) => (
                <button
                  type="button"
                  key={sn}
                  className={`${styles.chip} ${selectedSeasons.includes(sn) ? styles.chipSelected : ''}`}
                  onClick={() => toggleSeason(sn)}
                >
                  {sn}
                </button>
              ))}
            </div>
          </div>

          {/* Địa bàn */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Địa bàn / Điểm đến trọng điểm:</label>
            <div className={styles.chipList}>
              {AVAILABLE_DESTINATIONS.map((dest) => (
                <button
                  type="button"
                  key={dest}
                  className={`${styles.chip} ${selectedDestinations.includes(dest) ? styles.chipSelected : ''}`}
                  onClick={() => toggleDestination(dest)}
                >
                  {dest}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.calcPreview}>
            <span style={{ color: 'var(--color-ink-soft)', fontSize: '11px' }}>Tóm tắt phạm vi:</span>
            <strong style={{ color: 'var(--color-ink)' }}>{computedScopeSummary}</strong>
          </div>
        </div>

        {/* Phần 3: Chuẩn hóa Điều kiện kích hoạt */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>3️⃣</span>
            <span>Chuẩn hóa Điều kiện Kích hoạt (Condition Logic)</span>
          </div>

          <div className={styles.row3}>
            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Loại điều kiện</label>
              <select
                className={styles.select}
                value={conditionType}
                onChange={(e) => {
                  const ct = e.target.value as RuleConditionType;
                  setConditionType(ct);
                  if (ct === 'early_bird') {
                    setConditionOperator('>=');
                    setConditionVal('45');
                    setConditionUnit('ngày trước check-in');
                  } else if (ct === 'group_size') {
                    setConditionOperator('>=');
                    setConditionVal('15');
                    setConditionUnit('khách');
                  } else if (ct === 'stay_day') {
                    setConditionOperator('in');
                    setConditionVal('T6, T7');
                    setConditionUnit('đêm cuối tuần');
                  } else if (ct === 'min_nights') {
                    setConditionOperator('>=');
                    setConditionVal('2');
                    setConditionUnit('đêm liên tiếp');
                  } else if (ct === 'booking_volume') {
                    setConditionOperator('>=');
                    setConditionVal('20');
                    setConditionUnit('phòng');
                  }
                }}
              >
                <option value="stay_day">Ngày trong tuần (Cuối tuần / Trong tuần)</option>
                <option value="group_size">Quy mô đoàn khách (Pax)</option>
                <option value="early_bird">Đặt phòng sớm (Early Bird)</option>
                <option value="min_nights">Số đêm lưu trú tối thiểu (Min nights)</option>
                <option value="booking_volume">Số lượng phòng đặt (Volume)</option>
                <option value="special_event">Sự kiện / Lễ hội đặc biệt</option>
                <option value="all_bookings">Tất cả booking (Không điều kiện tiên quyết)</option>
                <option value="custom">Tùy chỉnh khác</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Toán tử</label>
              <select
                className={styles.select}
                value={conditionOperator}
                onChange={(e) => setConditionOperator(e.target.value as '>=' | '<=' | '==' | 'in')}
              >
                <option value=">=">&gt;= (Lớn hơn hoặc bằng)</option>
                <option value="<=">&lt;= (Nhỏ hơn hoặc bằng)</option>
                <option value="==">== (Bằng chính xác)</option>
                <option value="in">Thuộc tập hợp (in)</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Ngưỡng / Giá trị</label>
              <input
                className={styles.select}
                value={conditionVal}
                onChange={(e) => setConditionVal(e.target.value)}
                placeholder="Ví dụ: 15, 45, T6-T7..."
              />
            </div>
          </div>

          <div className={styles.calcPreview}>
            <span style={{ color: 'var(--color-ink-soft)', fontSize: '11px' }}>Điều kiện logic tự động:</span>
            <strong className={styles.calcFormula}>{computedConditionDesc}</strong>
          </div>
        </div>

        {/* Phần 4: Chuẩn hóa Mức điều chỉnh & Cách tính */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>4️⃣</span>
            <span>Chuẩn hóa Mức Điều chỉnh &amp; Cách Tính (Adjustment Definition)</span>
          </div>

          <div className={styles.row3}>
            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Kiểu điều chỉnh</label>
              <select
                className={styles.select}
                value={adjType}
                onChange={(e) => {
                  const at = e.target.value as RuleAdjustmentType;
                  setAdjType(at);
                  if (at === 'percentage_surcharge' || at === 'percentage_discount' || at === 'markup_margin') {
                    setAdjUnit('%');
                  } else if (at === 'fixed_surcharge' || at === 'fixed_discount') {
                    setAdjUnit('VNĐ/phòng/đêm');
                  } else if (at === 'foc_room') {
                    setAdjUnit('phòng FOC / 15 pax');
                  }
                }}
              >
                <option value="percentage_surcharge">Phụ thu theo % (Surcharge)</option>
                <option value="percentage_discount">Chiết khấu theo % (Discount)</option>
                <option value="fixed_surcharge">Phụ thu tiền cố định (VNĐ/phòng)</option>
                <option value="fixed_discount">Giảm trừ tiền mặt (VNĐ)</option>
                <option value="foc_room">Tặng phòng FOC (Miễn phí)</option>
                <option value="markup_margin">Định mức Markup lợi nhuận (%)</option>
                <option value="custom">Tùy biến khác</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Giá trị định mức</label>
              <input
                className={styles.select}
                type="number"
                value={adjValue}
                onChange={(e) => setAdjValue(e.target.value)}
                placeholder="Ví dụ: 15, 800000, 1..."
              />
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Căn cứ tính giá</label>
              <select
                className={styles.select}
                value={calculationBasis}
                onChange={(e) => setCalculationBasis(e.target.value)}
              >
                <option value="Giá hợp đồng NET">Giá hợp đồng NET</option>
                <option value="Tổng hóa đơn phòng">Tổng hóa đơn phòng</option>
                <option value="Chi phí NET tour">Chi phí NET tour</option>
                <option value="Đơn giá phòng / đêm">Đơn giá phòng / đêm</option>
              </select>
            </div>
          </div>

          <div className={styles.calcPreview}>
            <span style={{ color: 'var(--color-ink-soft)', fontSize: '11px' }}>Công thức tính toán:</span>
            <strong className={styles.calcFormula}>{computedAdjDesc}</strong>
          </div>
        </div>

        {/* Phần 5: Diễn giải & Ví dụ minh họa */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>5️⃣</span>
            <span>Diễn giải &amp; Ví dụ Minh họa</span>
          </div>

          <div>
            <label className={styles.selectLabel}>Diễn giải nguyên tắc cho Seller:</label>
            <textarea
              className={styles.textarea}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Nêu rõ lưu ý khi hệ thống áp dụng quy tắc này vào bảng tính..."
            />
          </div>

          <div>
            <label className={styles.selectLabel}>Ví dụ tính toán minh họa:</label>
            <textarea
              className={styles.textarea}
              value={exampleCalculation}
              onChange={(e) => setExampleCalculation(e.target.value)}
              placeholder="Ví dụ: Giá phòng 2.000.000đ → Cuối tuần = 2.300.000đ..."
            />
          </div>
        </div>
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Huỷ
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Đang lưu...' : 'Lưu quy tắc'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
