import { useState } from 'react';
import { Modal, Field, Button } from '@/components';
import type {
  Id,
  ServiceItem,
  CreateServiceItemInput,
  UpdateServiceItemInput,
  PartnerType,
} from '../../services/partner.types';
import styles from './PartnerServiceItemModal.module.css';

export interface PartnerServiceItemModalProps {
  partnerId: Id;
  partnerType?: PartnerType;
  initialData?: ServiceItem;
  onClose: () => void;
  onSubmit: (data: CreateServiceItemInput | UpdateServiceItemInput) => Promise<void>;
}

const COMMON_UNITS = [
  'suất/khách',
  'xe/ngày',
  'xe/chuyến',
  'vé/người',
  'ngày/tour',
  'giờ',
  'gói/dịch vụ',
];

export function PartnerServiceItemModal({
  partnerId,
  partnerType = 'restaurant',
  initialData,
  onClose,
  onSubmit,
}: PartnerServiceItemModalProps) {
  const isEdit = Boolean(initialData);

  const getDefaultCategory = () => {
    switch (partnerType) {
      case 'restaurant':
        return 'Set Menu Đoàn';
      case 'transport':
        return 'Thuê xe theo tour';
      case 'attraction':
        return 'Vé tham quan & Cáp treo';
      case 'guide':
        return 'HDV Quốc tế';
      default:
        return 'Dịch vụ tiêu chuẩn';
    }
  };

  const getDefaultUnit = () => {
    switch (partnerType) {
      case 'restaurant':
        return 'suất/khách';
      case 'transport':
        return 'xe/ngày';
      case 'attraction':
        return 'vé/người';
      case 'guide':
        return 'ngày/tour';
      default:
        return 'suất/khách';
    }
  };

  const [code, setCode] = useState(initialData?.code ?? '');
  const [name, setName] = useState(initialData?.name ?? '');
  const [category, setCategory] = useState(initialData?.category ?? getDefaultCategory());
  const [unit, setUnit] = useState(initialData?.unit ?? getDefaultUnit());
  const [publicPrice, setPublicPrice] = useState<number>(initialData?.publicPrice ?? 200000);
  const [netPrice, setNetPrice] = useState<number>(initialData?.netPrice ?? 160000);
  const [minPax, setMinPax] = useState<number | undefined>(initialData?.minPax);
  const [focPolicy, setFocPolicy] = useState(initialData?.focPolicy ?? '');
  const [description, setDescription] = useState(initialData?.description ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const discountPercent =
    publicPrice > 0 && netPrice <= publicPrice
      ? Math.round(((publicPrice - netPrice) / publicPrice) * 100)
      : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên dịch vụ');
      return;
    }
    if (netPrice <= 0) {
      setError('Đơn giá đại lý (Net) phải lớn hơn 0');
      return;
    }

    setSubmitting(true);
    setError(undefined);

    const generatedCode =
      code.trim() ||
      `SRV-${partnerType.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    try {
      if (isEdit && initialData) {
        await onSubmit({
          id: initialData.id,
          partnerId,
          code: generatedCode,
          name: name.trim(),
          category: category.trim(),
          unit: unit.trim(),
          publicPrice: Number(publicPrice) || 0,
          netPrice: Number(netPrice) || 0,
          minPax: minPax ? Number(minPax) : undefined,
          focPolicy: focPolicy.trim() || undefined,
          description: description.trim() || undefined,
        });
      } else {
        await onSubmit({
          partnerId,
          code: generatedCode,
          name: name.trim(),
          category: category.trim(),
          unit: unit.trim(),
          publicPrice: Number(publicPrice) || 0,
          netPrice: Number(netPrice) || 0,
          minPax: minPax ? Number(minPax) : undefined,
          focPolicy: focPolicy.trim() || undefined,
          description: description.trim() || undefined,
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi lưu dịch vụ');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh sửa Dịch vụ & Đơn giá Net' : 'Thêm Dịch vụ Cung ứng Mới'}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.errorBanner}>{error}</div>}

        <div className={styles.row}>
          <Field
            label="Mã dịch vụ"
            placeholder="Ví dụ: SET-TRAD-150"
            value={code}
            onChange={setCode}
          />
          <Field
            label="Nhóm / Danh mục dịch vụ"
            placeholder="Ví dụ: Set Menu Đoàn"
            value={category}
            onChange={setCategory}
          />
        </div>

        <Field
          label="Tên dịch vụ / Gói cung cấp"
          required
          placeholder="Ví dụ: Set Menu Hải Sản Biển Đảo (6 Món) hoặc Xe 29 Chỗ Bà Nà"
          value={name}
          onChange={setName}
        />

        <div className={styles.rowThree}>
          <div>
            <label className={styles.inputLabel}>Đơn vị tính *</label>
            <select
              className={styles.selectInput}
              value={unit}
              onChange={(e) => setUnit(e.target.value)}
            >
              {COMMON_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <Field
            label="Giá công bố (VND)"
            type="number"
            min={0}
            step={10000}
            value={String(publicPrice)}
            onChange={(val) => setPublicPrice(Number(val) || 0)}
          />

          <Field
            label="Giá đại lý Net (VND) *"
            required
            type="number"
            min={0}
            step={10000}
            value={String(netPrice)}
            onChange={(val) => setNetPrice(Number(val) || 0)}
          />
        </div>

        {/* Highlight discount preview */}
        <div className={styles.marginPreview}>
          <div className={styles.marginItem}>
            <span>Chênh lệch giá (Markup):</span>
            <strong style={{ color: 'var(--color-success)' }}>
              {(publicPrice - netPrice).toLocaleString('vi-VN')} VND
            </strong>
          </div>
          <div className={styles.marginItem}>
            <span>Tỷ lệ chiết khấu:</span>
            <span className={styles.discountBadge}>-{discountPercent}%</span>
          </div>
        </div>

        <div className={styles.row}>
          <Field
            label="Số lượng đoàn tối thiểu (Pax/Số lượng)"
            type="number"
            min={1}
            placeholder="Ví dụ: 10"
            value={minPax !== undefined ? String(minPax) : ''}
            onChange={(val) => setMinPax(val ? Number(val) : undefined)}
          />
          <Field
            label="Chính sách FOC (Miễn phí đi kèm)"
            placeholder="Ví dụ: Đoàn từ 15 khách miễn phí 1 HDV"
            value={focPolicy}
            onChange={setFocPolicy}
          />
        </div>

        <div>
          <label className={styles.inputLabel}>Mô tả chi tiết / Thực đơn / Quy cách</label>
          <textarea
            className={styles.textarea}
            rows={3}
            placeholder="Chi tiết các món ăn trong set menu, trang bị trên xe, hoặc các dịch vụ bao gồm trong vé..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className={styles.formActions}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Hủy bỏ
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Đang lưu...' : isEdit ? 'Lưu Dịch Vụ' : 'Thêm Dịch Vụ'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
