import { useState, useMemo } from 'react';
import { Modal, Button, Field } from '@/components';
import type {
  PriceException,
  CreatePriceExceptionInput,
  ExceptionType,
  StarRating,
  RoomCategory,
  RuleConditionType,
  RuleAdjustmentType,
} from '../../services/rule.types';
import { ROOM_CATEGORY_LABELS } from '../../services/rule.types';
import styles from './ExceptionFormModal.module.css';

interface Props {
  initialException?: PriceException;
  onClose: () => void;
  onSaved: (input: CreatePriceExceptionInput) => Promise<void>;
  loading?: boolean;
}

const AVAILABLE_STARS: StarRating[] = [3, 4, 5];
const AVAILABLE_ROOMS: RoomCategory[] = [
  'all',
  'standard',
  'superior',
  'deluxe',
  'suite',
  'villa',
  'family',
];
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

export function ExceptionFormModal({
  initialException,
  onClose,
  onSaved,
  loading = false,
}: Props) {
  // Thông tin chung & Bối cảnh Báo giá
  const [name, setName] = useState(initialException?.name ?? '');
  const [partnerName, setPartnerName] = useState(initialException?.partnerName ?? '');
  const [quoteCode, setQuoteCode] = useState(initialException?.quoteCode ?? '');
  const [tourName, setTourName] = useState(initialException?.tourName ?? '');
  const [sellerName, setSellerName] = useState(initialException?.sellerName ?? 'Nguyễn Văn Toàn');
  const [violatedRuleName, setViolatedRuleName] = useState(initialException?.violatedRuleName ?? '');
  const [requestedAdjustment, setRequestedAdjustment] = useState(initialException?.requestedAdjustment ?? '');
  const [reason, setReason] = useState(initialException?.reason ?? '');

  const [type, setType] = useState<ExceptionType>(
    initialException?.type ?? 'markup_override'
  );
  const [seasonName, setSeasonName] = useState(
    initialException?.seasonName ?? 'Mùa Cao Điểm Hè 2026'
  );
  const [documentRef, setDocumentRef] = useState(initialException?.documentRef ?? '');

  // Scope
  const [selectedStars, setSelectedStars] = useState<StarRating[]>(
    initialException?.applicableStarRatings ?? [5]
  );
  const [selectedRooms, setSelectedRooms] = useState<RoomCategory[]>(
    initialException?.applicableRoomCategories ?? ['deluxe', 'suite']
  );
  const [selectedSegments, setSelectedSegments] = useState<string[]>(
    initialException?.applicableMarketSegments ?? ['Âu - Mỹ (Inbound Long-haul)']
  );
  const [selectedSeasons, setSelectedSeasons] = useState<string[]>(
    initialException?.applicableSeasons ?? ['Mùa Cao Điểm Hè 2026']
  );

  // Chuẩn hóa Điều kiện
  const [conditionType, setConditionType] = useState<RuleConditionType>(
    initialException?.condition?.type ?? 'group_size'
  );
  const [conditionOperator, setConditionOperator] = useState<'>=' | '<=' | '==' | 'in'>(
    initialException?.condition?.operator ?? '>='
  );
  const [conditionVal, setConditionVal] = useState<string>(
    initialException?.condition?.value !== undefined ? String(initialException.condition.value) : '40'
  );
  const [conditionUnit, setConditionUnit] = useState<string>(
    initialException?.condition?.unit ?? 'khách người lớn'
  );

  // Chuẩn hóa Mức điều chỉnh
  const [adjType, setAdjType] = useState<RuleAdjustmentType>(
    initialException?.adjustmentDetail?.type ?? 'markup_margin'
  );
  const [adjValue, setAdjValue] = useState<string>(
    initialException?.adjustmentDetail?.value !== undefined ? String(initialException.adjustmentDetail.value) : '12.5'
  );
  const [adjUnit, setAdjUnit] = useState<string>(
    initialException?.adjustmentDetail?.unit ?? '% trên giá NET'
  );
  const [calculationBasis, setCalculationBasis] = useState<string>(
    initialException?.adjustmentDetail?.calculationBasis ?? 'Tổng chi phí NET toàn tour'
  );

  // Hiệu lực & Ghi chú
  const [validFrom, setValidFrom] = useState(initialException?.validFrom ?? '2026-09-20');
  const [validTo, setValidTo] = useState(initialException?.validTo ?? '2026-10-31');
  const [note, setNote] = useState(initialException?.note ?? '');

  // Toggle helpers
  const toggleStar = (star: StarRating) => {
    setSelectedStars((prev) =>
      prev.includes(star) ? (prev.length > 1 ? prev.filter((s) => s !== star) : prev) : [...prev, star]
    );
  };

  const toggleRoom = (rc: RoomCategory) => {
    if (rc === 'all') {
      setSelectedRooms(['all']);
      return;
    }
    setSelectedRooms((prev) => {
      const filtered = prev.filter((r) => r !== 'all');
      return filtered.includes(rc)
        ? filtered.length > 1
          ? filtered.filter((r) => r !== rc)
          : ['all']
        : [...filtered, rc];
    });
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

  // Diễn giải điều kiện logic
  const computedConditionDesc = useMemo(() => {
    switch (conditionType) {
      case 'early_bird':
        return `Đặt phòng trước ngày check-in ${conditionOperator} ${conditionVal} ${conditionUnit} và thanh toán theo quy định`;
      case 'group_size':
        return `Đoàn khách đạt quy mô ${conditionOperator} ${conditionVal} ${conditionUnit}`;
      case 'special_event':
        return `Áp dụng trong thời gian diễn ra sự kiện: ${conditionVal}`;
      case 'booking_volume':
        return `Đặt từ ${conditionVal} ${conditionUnit} trở lên`;
      case 'min_nights':
        return `Lưu trú tối thiểu ${conditionOperator} ${conditionVal} ${conditionUnit}`;
      default:
        return `${conditionVal} (${conditionUnit})`;
    }
  }, [conditionType, conditionOperator, conditionVal, conditionUnit]);

  // Diễn giải mức điều chỉnh
  const computedAdjDesc = useMemo(() => {
    const num = parseFloat(adjValue) || 0;
    switch (adjType) {
      case 'percentage_discount':
        return `Giảm trực tiếp -${num}% trên ${calculationBasis}`;
      case 'percentage_surcharge':
        return `Phụ thu thêm +${num}% trên ${calculationBasis}`;
      case 'fixed_surcharge':
        return `Phụ thu cố định +${num.toLocaleString('vi-VN')} VNĐ/phòng trên ${calculationBasis}`;
      case 'fixed_discount':
        return `Giảm trừ tiền mặt -${num.toLocaleString('vi-VN')} VNĐ trên ${calculationBasis}`;
      case 'free_upgrade':
        return `Miễn phí nâng hạng phòng cho ${num} phòng VIP của đoàn`;
      case 'markup_margin':
        return `Áp dụng biên độ Markup đặc cách ${num}% trên ${calculationBasis}`;
      default:
        return `${num} ${adjUnit} trên ${calculationBasis}`;
    }
  }, [adjType, adjValue, adjUnit, calculationBasis]);

  const handleSubmit = async () => {
    if (!name.trim() || !partnerName.trim()) {
      alert('Vui lòng điền đầy đủ tiêu đề ngoại lệ và tên đối tác');
      return;
    }

    const numVal = parseFloat(adjValue) || 0;

    await onSaved({
      name: name.trim(),
      partnerName: partnerName.trim(),
      quoteCode: quoteCode.trim() || undefined,
      tourName: tourName.trim() || undefined,
      sellerName: sellerName.trim() || undefined,
      violatedRuleName: violatedRuleName.trim() || undefined,
      requestedAdjustment: requestedAdjustment.trim() || computedAdjDesc,
      reason: reason.trim() || undefined,
      managerDecision: 'approved',
      applicableStarRatings: selectedStars,
      applicableRoomCategories: selectedRooms,
      applicableMarketSegments: selectedSegments,
      applicableSeasons: selectedSeasons,
      seasonName,
      type,
      condition: {
        type: conditionType,
        operator: conditionOperator,
        value: conditionVal,
        unit: conditionUnit,
        description: computedConditionDesc,
      },
      adjustmentDetail: {
        type: adjType,
        value: numVal,
        unit: adjUnit,
        calculationBasis,
        description: computedAdjDesc,
      },
      conditions: computedConditionDesc,
      adjustment: computedAdjDesc,
      validFrom,
      validTo,
      documentRef: documentRef.trim() || 'Tờ trình phê duyệt ngoại lệ Manager',
      note: note.trim(),
    });
  };

  return (
    <Modal
      title={initialException ? 'Chỉnh sửa Yêu cầu Ngoại lệ' : 'Tạo mới / Phê duyệt Ngoại lệ Báo giá (Quotation Override)'}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.form}>
        {/* Phần 1: Thông tin báo giá & Bối cảnh Seller */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>1️⃣</span>
            <span>Bối cảnh Báo giá &amp; Nhân viên Yêu cầu</span>
          </div>

          <Field
            label="Tiêu đề yêu cầu ngoại lệ"
            required
            placeholder="Ví dụ: Yêu cầu biệt lệ hạ sàn Markup đoàn TUI Germany 45 pax..."
            value={name}
            onChange={setName}
          />

          <div className={styles.row3}>
            <Field
              label="Mã Báo giá Tour (Quote Code)"
              placeholder="Ví dụ: QT-2026-EU-089"
              value={quoteCode}
              onChange={setQuoteCode}
            />
            <Field
              label="Khách sạn / Đối tác"
              required
              placeholder="Ví dụ: Furama Resort, Novotel..."
              value={partnerName}
              onChange={setPartnerName}
            />
            <Field
              label="Nhân viên kinh doanh (Seller)"
              placeholder="Ví dụ: Nguyễn Văn Toàn"
              value={sellerName}
              onChange={setSellerName}
            />
          </div>

          <Field
            label="Tên hành trình tour"
            placeholder="Ví dụ: Hành trình Di sản Miền Trung 7N6Đ (German Market)"
            value={tourName}
            onChange={setTourName}
          />

          <div className={styles.row2}>
            <Field
              label="Quy tắc chuẩn bị vi phạm / Cần vượt rào"
              placeholder="Ví dụ: RULE-MARKUP-INBOUND-EUUS (Sàn tối thiểu 16%)"
              value={violatedRuleName}
              onChange={setViolatedRuleName}
            />
            <Field
              label="Mức điều chỉnh đề xuất"
              placeholder="Ví dụ: Hạ sàn Markup từ 16% xuống 12.5%"
              value={requestedAdjustment}
              onChange={setRequestedAdjustment}
            />
          </div>

          <Field
            label="Lý do giải trình thương mại của Seller"
            placeholder="Nêu rõ quy mô đoàn, thời hạn chốt hợp đồng, lợi ích doanh thu..."
            value={reason}
            onChange={setReason}
          />
        </div>

        {/* Phần 2: Phạm vi áp dụng & Hạng phòng */}
        <div className={`${styles.section} ${styles.sectionHighlight}`}>
          <div className={styles.sectionTitle}>
            <span>2️⃣</span>
            <span>Phạm vi Áp dụng &amp; Hạng phòng Khách sạn (Scope Criteria)</span>
          </div>

          {/* Hạng sao */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Hạng sao áp dụng:</label>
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

          {/* Hạng phòng cụ thể */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Hạng phòng được áp dụng ngoại lệ (Room Categories):</label>
            <div className={styles.chipList}>
              {AVAILABLE_ROOMS.map((rc) => (
                <button
                  type="button"
                  key={rc}
                  className={`${styles.chip} ${selectedRooms.includes(rc) ? styles.chipSelected : ''}`}
                  onClick={() => toggleRoom(rc)}
                >
                  🛏️ {ROOM_CATEGORY_LABELS[rc]}
                </button>
              ))}
            </div>
          </div>

          {/* Phân khúc */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Phân khúc quốc tịch:</label>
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

          {/* Mùa áp dụng */}
          <div className={styles.chipGroup}>
            <label className={styles.selectLabel}>Mùa du lịch liên kết:</label>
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
        </div>

        {/* Phần 3: Chuẩn hóa Điều kiện */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>3️⃣</span>
            <span>Chuẩn hóa Điều kiện Kích hoạt Biệt lệ</span>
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
                    setConditionVal('40');
                    setConditionUnit('khách');
                  } else if (ct === 'special_event') {
                    setConditionOperator('in');
                    setConditionVal('Sự kiện Doanh nghiệp MICE');
                    setConditionUnit('loại hợp đồng');
                  }
                }}
              >
                <option value="group_size">Quy mô đoàn khách (Pax)</option>
                <option value="early_bird">Đặt sớm (Early-Bird)</option>
                <option value="special_event">Sự kiện đặc biệt đối tác</option>
                <option value="min_nights">Số đêm lưu trú tối thiểu</option>
                <option value="booking_volume">Số lượng phòng đặt (Volume)</option>
                <option value="custom">Thỏa thuận riêng</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Toán tử</label>
              <select
                className={styles.select}
                value={conditionOperator}
                onChange={(e) => setConditionOperator(e.target.value as '>=' | '<=' | '==' | 'in')}
              >
                <option value=">=">&gt;= (Tối thiểu)</option>
                <option value="<=">&lt;= (Tối đa)</option>
                <option value="==">== (Chính xác)</option>
                <option value="in">Thuộc sự kiện (in)</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Giá trị ngưỡng</label>
              <input
                className={styles.select}
                value={conditionVal}
                onChange={(e) => setConditionVal(e.target.value)}
                placeholder="Ví dụ: 45, 30, Đêm thi DIFF..."
              />
            </div>
          </div>

          <div className={styles.calcPreview}>
            <span style={{ color: 'var(--color-ink-soft)', fontSize: '11px' }}>Điều kiện chuẩn:</span>
            <strong className={styles.calcFormula}>{computedConditionDesc}</strong>
          </div>
        </div>

        {/* Phần 4: Chuẩn hóa Mức điều chỉnh */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>4️⃣</span>
            <span>Chuẩn hóa Mức Điều chỉnh &amp; Cách Tính</span>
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
                  if (at === 'percentage_discount') setAdjUnit('% trên giá NET');
                  if (at === 'fixed_surcharge') setAdjUnit('VNĐ/phòng/đêm');
                  if (at === 'free_upgrade') setAdjUnit('phòng nâng hạng VIP');
                  if (at === 'markup_margin') setAdjUnit('% trên giá NET');
                }}
              >
                <option value="markup_margin">Biên độ Markup đặc cách (%)</option>
                <option value="percentage_discount">Chiết khấu theo % (Discount)</option>
                <option value="fixed_surcharge">Phụ thu cố định VNĐ (Event Surcharge)</option>
                <option value="free_upgrade">Miễn phí nâng hạng phòng (Upgrade)</option>
                <option value="fixed_discount">Giảm trừ tiền mặt VNĐ</option>
              </select>
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Giá trị điều chỉnh</label>
              <input
                className={styles.select}
                type="number"
                value={adjValue}
                onChange={(e) => setAdjValue(e.target.value)}
                placeholder="Ví dụ: 12.5, 8, 800000..."
              />
            </div>

            <div className={styles.selectGroup}>
              <label className={styles.selectLabel}>Căn cứ tính giá</label>
              <select
                className={styles.select}
                value={calculationBasis}
                onChange={(e) => setCalculationBasis(e.target.value)}
              >
                <option value="Tổng chi phí NET toàn tour">Tổng chi phí NET toàn tour</option>
                <option value="Giá hợp đồng NET mọi hạng phòng">Giá hợp đồng NET mọi hạng phòng</option>
                <option value="Đã bao gồm Gala Dinner Buffet">Đã bao gồm Gala Dinner Buffet</option>
                <option value="Chính sách độc quyền đối tác">Chính sách độc quyền đối tác</option>
                <option value="Tổng hóa đơn phòng NET">Tổng hóa đơn phòng NET</option>
              </select>
            </div>
          </div>

          <div className={styles.calcPreview}>
            <span style={{ color: 'var(--color-ink-soft)', fontSize: '11px' }}>Công thức áp dụng tự động:</span>
            <strong className={styles.calcFormula}>{computedAdjDesc}</strong>
          </div>
        </div>

        {/* Phần 5: Hiệu lực & Ghi chú */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>5️⃣</span>
            <span>Thời hạn Hiệu lực &amp; Văn bản Căn cứ</span>
          </div>

          <div className={styles.row2}>
            <Field
              label="Hiệu lực từ ngày"
              required
              type="date"
              value={validFrom}
              onChange={setValidFrom}
            />
            <Field
              label="Hiệu lực đến ngày"
              required
              type="date"
              value={validTo}
              onChange={setValidTo}
            />
          </div>

          <Field
            label="Số phụ lục HĐ / Tờ trình phê duyệt"
            placeholder="Ví dụ: Phiếu trình phê duyệt ngoại lệ số 18/2026/TTr-INBOUND"
            value={documentRef}
            onChange={setDocumentRef}
          />

          <Field
            label="Ghi chú nội bộ cho Seller khi xuất báo giá"
            placeholder="Ví dụ: Đã kiểm tra cọc 50%; yêu cầu thanh toán toàn bộ trước khởi hành..."
            value={note}
            onChange={setNote}
          />
        </div>
      </div>

      <Modal.Footer>
        <Button variant="ghost" onClick={onClose} disabled={loading}>
          Huỷ
        </Button>
        <Button variant="primary" onClick={handleSubmit} disabled={loading}>
          {loading ? 'Đang lưu...' : 'Lưu & Phê duyệt Ngoại lệ'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
