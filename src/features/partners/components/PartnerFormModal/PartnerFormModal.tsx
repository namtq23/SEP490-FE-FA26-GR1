import { useState } from 'react';
import { Modal, Field, Button } from '@/components';
import type {
  PartnerDetail,
  PartnerSummary,
  CreatePartnerInput,
  UpdatePartnerInput,
  PartnerType,
  PartnerTier,
  PaymentTerms,
} from '../../services/partner.types';
import styles from './PartnerFormModal.module.css';

export interface PartnerFormModalProps {
  initialData?: PartnerDetail | PartnerSummary;
  onClose: () => void;
  onSubmit: (data: CreatePartnerInput | UpdatePartnerInput) => Promise<void>;
}

const PARTNER_TYPES: { type: PartnerType; label: string; icon: string }[] = [
  { type: 'restaurant', label: 'Nhà hàng & F&B', icon: '🍽️' },
  { type: 'transport', label: 'Vận chuyển & Xe', icon: '🚌' },
  { type: 'attraction', label: 'Cảnh điểm & Vé', icon: '🎟️' },
  { type: 'hotel', label: 'Khách sạn liên kết', icon: '🏨' },
  { type: 'guide', label: 'Hướng dẫn viên', icon: '🚩' },
  { type: 'other', label: 'Dịch vụ khác', icon: '📦' },
];

const DESTINATIONS = [
  'Đà Nẵng',
  'Quảng Nam',
  'Khánh Hòa',
  'Hà Nội',
  'Quảng Ninh',
  'Lào Cai',
  'Kiên Giang',
  'Thừa Thiên Huế',
  'Lâm Đồng',
  'TP. Hồ Chí Minh',
];

export function PartnerFormModal({ initialData, onClose, onSubmit }: PartnerFormModalProps) {
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? '');
  const [shortName, setShortName] = useState(initialData?.shortName ?? '');
  const [serviceType, setServiceType] = useState<PartnerType>(initialData?.serviceType ?? 'restaurant');
  const [tier, setTier] = useState<PartnerTier>(initialData?.tier ?? 'standard');
  const [area, setArea] = useState(initialData?.area ?? 'Đà Nẵng');
  const [address, setAddress] = useState(initialData?.address ?? '');
  const [contactPerson, setContactPerson] = useState(initialData?.contactPerson ?? '');
  const [contactPhone, setContactPhone] = useState(initialData?.contactPhone ?? '');
  const [contactEmail, setContactEmail] = useState(initialData?.contactEmail ?? '');
  const [taxCode, setTaxCode] = useState(initialData?.taxCode ?? '');
  const [contractCode, setContractCode] = useState(initialData?.contractCode ?? '');
  const [contractValidFrom, setContractValidFrom] = useState(initialData?.contractValidFrom ?? '2026-01-01');
  const [contractValidTo, setContractValidTo] = useState(initialData?.contractValidTo ?? '2026-12-31');
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerms>(initialData?.paymentTerms ?? 'credit_30d');
  const [commissionPercent, setCommissionPercent] = useState<number>(initialData?.commissionPercent ?? 10);
  const [creditLimit, setCreditLimit] = useState<number>(initialData?.creditLimit ?? 50000000);
  const [website, setWebsite] = useState(
    'website' in (initialData || {}) ? ((initialData as PartnerDetail).website ?? '') : ''
  );
  const [description, setDescription] = useState(
    'description' in (initialData || {}) ? ((initialData as PartnerDetail).description ?? '') : ''
  );
  const [cancellationPolicy, setCancellationPolicy] = useState(
    'contract' in (initialData || {}) ? ((initialData as PartnerDetail).contract?.cancellationPolicy ?? '') : ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên đối tác / công ty');
      return;
    }
    if (!address.trim()) {
      setError('Vui lòng nhập địa chỉ trụ sở');
      return;
    }
    if (!contactPerson.trim()) {
      setError('Vui lòng nhập họ tên người phụ trách liên hệ');
      return;
    }
    if (!contactPhone.trim()) {
      setError('Vui lòng nhập số điện thoại liên hệ');
      return;
    }

    setSubmitting(true);
    setError(undefined);

    try {
      const generatedContractCode =
        contractCode.trim() ||
        `HĐĐL-${new Date().getFullYear()}/${(shortName || name).slice(0, 4).toUpperCase()}`;

      if (isEdit && initialData) {
        await onSubmit({
          id: initialData.id,
          name: name.trim(),
          shortName: shortName.trim() || name.trim(),
          serviceType,
          tier,
          area,
          address: address.trim(),
          contactPerson: contactPerson.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          taxCode: taxCode.trim(),
          contractCode: generatedContractCode,
          contractValidFrom,
          contractValidTo,
          paymentTerms,
          commissionPercent: Number(commissionPercent) || 0,
          creditLimit: Number(creditLimit) || 0,
          website: website.trim(),
          description: description.trim(),
          cancellationPolicy: cancellationPolicy.trim(),
        });
      } else {
        await onSubmit({
          name: name.trim(),
          shortName: shortName.trim() || name.trim(),
          serviceType,
          tier,
          area,
          address: address.trim(),
          contactPerson: contactPerson.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          taxCode: taxCode.trim(),
          contractCode: generatedContractCode,
          contractValidFrom,
          contractValidTo,
          paymentTerms,
          commissionPercent: Number(commissionPercent) || 0,
          creditLimit: Number(creditLimit) || 0,
          website: website.trim(),
          description: description.trim(),
          cancellationPolicy: cancellationPolicy.trim(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi lưu thông tin đối tác');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh sửa Thông tin Đối tác Dịch vụ' : 'Thêm Đối Tác Dịch Vụ Mới'}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.errorBanner}>{error}</div>}

        {/* Section 1: Phân loại & Thông tin cơ sở */}
        <div className={styles.sectionTitle}>🏢 Phân loại & Thông tin đối tác</div>

        <div>
          <label className={styles.inputLabel}>
            Loại hình dịch vụ du lịch <span style={{ color: 'var(--color-danger)' }}>*</span>
          </label>
          <div className={styles.typeGrid}>
            {PARTNER_TYPES.map((t) => (
              <button
                type="button"
                key={t.type}
                className={`${styles.typeBtn} ${serviceType === t.type ? styles.typeBtnActive : ''}`}
                onClick={() => setServiceType(t.type)}
              >
                <span className={styles.typeIcon}>{t.icon}</span>
                <span>{t.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className={styles.row}>
          <Field
            label="Tên doanh nghiệp / Đối tác"
            required
            placeholder="Ví dụ: Nhà hàng Ẩm thực Cơm Niêu Ánh Dương"
            value={name}
            onChange={setName}
          />
          <Field
            label="Tên viết tắt / Thương hiệu"
            placeholder="Ví dụ: Cơm Niêu Ánh Dương"
            value={shortName}
            onChange={setShortName}
          />
        </div>

        <div className={styles.rowThree}>
          <div>
            <label className={styles.inputLabel}>Phân hạng đối tác (Tier)</label>
            <select
              className={styles.selectInput}
              value={tier}
              onChange={(e) => setTier(e.target.value as PartnerTier)}
            >
              <option value="strategic">⭐ Chiến lược (Tier 1)</option>
              <option value="preferred">🔷 Ưu tiên (Tier 2)</option>
              <option value="standard">🔹 Tiêu chuẩn (Tier 3)</option>
              <option value="potential">🌱 Tiềm năng</option>
            </select>
          </div>

          <div>
            <label className={styles.inputLabel}>Điểm đến / Khu vực</label>
            <select
              className={styles.selectInput}
              value={area}
              onChange={(e) => setArea(e.target.value)}
            >
              {DESTINATIONS.map((dest) => (
                <option key={dest} value={dest}>
                  {dest}
                </option>
              ))}
            </select>
          </div>

          <Field
            label="Mã số thuế"
            placeholder="Ví dụ: 0401889922"
            value={taxCode}
            onChange={setTaxCode}
          />
        </div>

        <Field
          label="Địa chỉ trụ sở / Cơ sở phục vụ"
          required
          placeholder="Ví dụ: 128 Nguyễn Tri Phương, Phường Chính Gián, Quận Thanh Khê, Đà Nẵng"
          value={address}
          onChange={setAddress}
        />

        {/* Section 2: Người đại diện & Liên hệ */}
        <div className={styles.sectionTitle}>👤 Người phụ trách & Liên hệ</div>

        <div className={styles.rowThree}>
          <Field
            label="Họ tên người phụ trách"
            required
            placeholder="Ví dụ: Bà Nguyễn Thùy Linh"
            value={contactPerson}
            onChange={setContactPerson}
          />
          <Field
            label="Số điện thoại / Hotline"
            required
            placeholder="Ví dụ: +84 236 3892 888"
            value={contactPhone}
            onChange={setContactPhone}
          />
          <Field
            label="Email liên hệ"
            placeholder="sales@partner.com"
            value={contactEmail}
            onChange={setContactEmail}
          />
        </div>

        <div className={styles.row}>
          <Field
            label="Website"
            placeholder="https://partner.vn"
            value={website}
            onChange={setWebsite}
          />
          <div>
            <label className={styles.inputLabel}>Mô tả năng lực cung ứng</label>
            <input
              className={styles.selectInput}
              placeholder="Sức chứa, năng lực đội xe, đặc sản ẩm thực..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        {/* Section 3: Hợp đồng & Công nợ */}
        <div className={styles.sectionTitle}>📑 Hợp đồng & Điều khoản thương mại</div>

        <div className={styles.rowThree}>
          <Field
            label="Số hợp đồng đại lý"
            placeholder="HĐĐL-2026/AD-REST"
            value={contractCode}
            onChange={setContractCode}
          />
          <Field
            label="Hiệu lực từ ngày"
            type="date"
            value={contractValidFrom}
            onChange={setContractValidFrom}
          />
          <Field
            label="Hiệu lực đến ngày"
            type="date"
            value={contractValidTo}
            onChange={setContractValidTo}
          />
        </div>

        <div className={styles.rowThree}>
          <div>
            <label className={styles.inputLabel}>Điều khoản công nợ</label>
            <select
              className={styles.selectInput}
              value={paymentTerms}
              onChange={(e) => setPaymentTerms(e.target.value as PaymentTerms)}
            >
              <option value="credit_30d">Công nợ 30 ngày (Định kỳ tháng)</option>
              <option value="credit_15d">Công nợ 15 ngày (2 đợt/tháng)</option>
              <option value="credit_7d">Công nợ 7 ngày sau tour</option>
              <option value="prepaid">Thanh toán trước / Ký quỹ</option>
              <option value="monthly">Gối đầu cuối tháng</option>
            </select>
          </div>

          <Field
            label="Chiết khấu đại lý (%)"
            type="number"
            min={0}
            max={100}
            value={String(commissionPercent)}
            onChange={(val) => setCommissionPercent(Number(val) || 0)}
          />

          <Field
            label="Hạn mức tín dụng (VND)"
            type="number"
            min={0}
            step={5000000}
            value={String(creditLimit)}
            onChange={(val) => setCreditLimit(Number(val) || 0)}
          />
        </div>

        <div>
          <label className={styles.inputLabel}>Chính sách phạt hủy (Cancellation Policy)</label>
          <textarea
            className={styles.textarea}
            rows={2}
            placeholder="Ví dụ: Báo hủy trước 24h không tính phí; báo hủy trong ngày tính 50% tiền suất ăn đã đặt."
            value={cancellationPolicy}
            onChange={(e) => setCancellationPolicy(e.target.value)}
          />
        </div>

        <div className={styles.formActions}>
          <Button variant="secondary" type="button" onClick={onClose} disabled={submitting}>
            Hủy bỏ
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting ? 'Đang lưu...' : isEdit ? 'Lưu Thay Đổi' : 'Thêm Đối Tác'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
