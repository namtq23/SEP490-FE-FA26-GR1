import { useState } from 'react';
import { Modal, Button, Field } from '@/components';
import type {
  PriceRule,
  CreatePriceRuleInput,
  RuleCategory,
  RuleTargetType,
  FormulaType,
} from '../../services/rule.types';
import styles from './RuleFormModal.module.css';

interface Props {
  initialRule?: PriceRule;
  onClose: () => void;
  onSaved: (input: CreatePriceRuleInput) => Promise<void>;
  loading?: boolean;
}

export function RuleFormModal({
  initialRule,
  onClose,
  onSaved,
  loading = false,
}: Props) {
  const [name, setName] = useState(initialRule?.name ?? '');
  const [category, setCategory] = useState<RuleCategory>(
    initialRule?.category ?? 'surcharge'
  );
  const [targetType, setTargetType] = useState<RuleTargetType>(
    initialRule?.targetType ?? 'star_rating'
  );
  const [scopeDescription, setScopeDescription] = useState(
    initialRule?.scopeDescription ?? ''
  );
  const [formulaType, setFormulaType] = useState<FormulaType>(
    initialRule?.formulaType ?? 'percentage'
  );
  const [value, setValue] = useState(initialRule ? String(initialRule.value) : '15');
  const [unit, setUnit] = useState(initialRule?.unit ?? '%');
  const [description, setDescription] = useState(initialRule?.description ?? '');
  const [exampleCalculation, setExampleCalculation] = useState(
    initialRule?.exampleCalculation ?? ''
  );

  const handleSubmit = async () => {
    if (!name.trim()) {
      alert('Vui lòng nhập tên quy tắc định giá');
      return;
    }
    const numVal = parseFloat(value);
    if (isNaN(numVal)) {
      alert('Vui lòng nhập giá trị số hợp lệ');
      return;
    }

    await onSaved({
      name,
      category,
      targetType,
      scopeDescription: scopeDescription || 'Áp dụng chung',
      formulaType,
      value: numVal,
      unit,
      description,
      exampleCalculation,
    });
  };

  return (
    <Modal
      title={initialRule ? 'Chỉnh sửa Quy tắc Giá' : 'Thêm mới Quy tắc Định giá'}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.form}>
        <Field
          label="Tên quy tắc định giá"
          required
          placeholder="Ví dụ: Quy tắc phụ thu cuối tuần khách sạn 5 sao..."
          value={name}
          onChange={setName}
        />

        <div className={styles.row2}>
          <div className={styles.selectGroup}>
            <label className={styles.selectLabel}>Phân loại quy tắc</label>
            <select
              className={styles.select}
              value={category}
              onChange={(e) => setCategory(e.target.value as RuleCategory)}
            >
              <option value="surcharge">Phụ thu (Surcharge)</option>
              <option value="discount">Chiết khấu / Giảm trừ (Discount)</option>
              <option value="foc">Chính sách FOC Hướng dẫn viên</option>
              <option value="markup">Định mức Markup lợi nhuận</option>
              <option value="min_stay">Số đêm lưu trú tối thiểu (Min Stay)</option>
            </select>
          </div>

          <div className={styles.selectGroup}>
            <label className={styles.selectLabel}>Đối tượng áp dụng</label>
            <select
              className={styles.select}
              value={targetType}
              onChange={(e) => setTargetType(e.target.value as RuleTargetType)}
            >
              <option value="star_rating">Theo Hạng sao khách sạn (3★, 4★, 5★)</option>
              <option value="season">Theo Mùa (Cao điểm / Thấp điểm)</option>
              <option value="market_segment">Theo Phân khúc thị trường khách</option>
              <option value="pax_scale">Theo Quy mô đoàn khách (Pax)</option>
              <option value="all">Toàn bộ hệ thống</option>
            </select>
          </div>
        </div>

        <Field
          label="Phạm vi chi tiết"
          placeholder="Ví dụ: Toàn bộ resort ven biển Đà Nẵng & Nha Trang..."
          value={scopeDescription}
          onChange={setScopeDescription}
        />

        <div className={styles.row2}>
          <div className={styles.selectGroup}>
            <label className={styles.selectLabel}>Kiểu công thức</label>
            <select
              className={styles.select}
              value={formulaType}
              onChange={(e) => {
                const ft = e.target.value as FormulaType;
                setFormulaType(ft);
                if (ft === 'percentage') setUnit('%');
                if (ft === 'fixed_amount') setUnit('VNĐ/đêm');
                if (ft === 'custom') setUnit('phòng FOC / đoàn');
              }}
            >
              <option value="percentage">Theo Tỷ lệ phần trăm (%)</option>
              <option value="fixed_amount">Số tiền cố định (VNĐ)</option>
              <option value="custom">Quy tắc định mức / Số lượng FOC</option>
            </select>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-2)' }}>
            <Field
              label="Mức giá trị"
              required
              type="number"
              value={value}
              onChange={setValue}
            />
            <Field
              label="Đơn vị tính"
              value={unit}
              onChange={setUnit}
            />
          </div>
        </div>

        <div>
          <label
            style={{
              display: 'block',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--color-ink)',
              marginBottom: 'var(--space-1)',
            }}
          >
            Mô tả nguyên tắc áp dụng
          </label>
          <textarea
            className={styles.textarea}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Nêu rõ điều kiện kích hoạt tự động của quy tắc khi nhân viên tính giá..."
          />
        </div>

        <div>
          <label
            style={{
              display: 'block',
              fontSize: 'var(--text-sm)',
              fontWeight: 500,
              color: 'var(--color-ink)',
              marginBottom: 'var(--space-1)',
            }}
          >
            Ví dụ tính toán minh họa
          </label>
          <textarea
            className={styles.textarea}
            value={exampleCalculation}
            onChange={(e) => setExampleCalculation(e.target.value)}
            placeholder="Ví dụ: Giá phòng 2.000.000đ → Cuối tuần = 2.300.000đ..."
          />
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
