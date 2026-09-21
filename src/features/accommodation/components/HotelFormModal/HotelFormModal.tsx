import { useState } from 'react';
import { Modal, Field, Button } from '@/components';
import type {
  HotelDetail,
  HotelSummary,
  CreateHotelInput,
  UpdateHotelInput,
  StarRating,
  FiveStarClass,
} from '../../services/hotel.types';
import styles from './HotelFormModal.module.css';

export interface HotelFormModalProps {
  initialData?: HotelDetail | HotelSummary;
  onClose: () => void;
  onSubmit: (data: CreateHotelInput | UpdateHotelInput) => Promise<void>;
}

const COMMON_AMENITIES = [
  'Bãi biển riêng',
  'Hồ bơi vô cực',
  'Hồ bơi trong nhà 4 mùa',
  'Spa & Massage',
  'Phòng hội nghị MICE',
  'Sky Bar / Rooftop Bar',
  'Sân Golf',
  'Phòng Gym & Yoga',
  'Công viên nước / Vui chơi',
  'Xe đưa đón sân bay',
  'Cáp treo',
  'Nhà hàng ẩm thực Á - Âu',
];

const DESTINATIONS = [
  'Đà Nẵng',
  'Nha Trang',
  'Hà Nội',
  'Hạ Long',
  'Sa Pa',
  'Phú Quốc',
  'Hội An',
  'Huế',
  'Đà Lạt',
  'TP. Hồ Chí Minh',
];

export function HotelFormModal({ initialData, onClose, onSubmit }: HotelFormModalProps) {
  const isEdit = Boolean(initialData);

  const [name, setName] = useState(initialData?.name ?? '');
  const [star, setStar] = useState<StarRating>((initialData?.star as StarRating) ?? 5);
  const [fiveStarClass, setFiveStarClass] = useState<FiveStarClass>(
    initialData?.fiveStarClass ?? 'international'
  );
  const [area, setArea] = useState(initialData?.area ?? 'Đà Nẵng');
  const [district, setDistrict] = useState(initialData?.district ?? '');
  const [address, setAddress] = useState(initialData?.address ?? '');
  const [contactPerson, setContactPerson] = useState(initialData?.contactPerson ?? '');
  const [contactPhone, setContactPhone] = useState(initialData?.contactPhone ?? '');
  const [contactEmail, setContactEmail] = useState(initialData?.contactEmail ?? '');
  const [contractNumber, setContractNumber] = useState(initialData?.contractNumber ?? '');
  const [contractValidFrom, setContractValidFrom] = useState(
    initialData?.contractValidFrom ?? '2026-01-01'
  );
  const [contractValidTo, setContractValidTo] = useState(
    initialData?.contractValidTo ?? '2026-12-31'
  );
  const [featuredAmenities, setFeaturedAmenities] = useState<string[]>(
    initialData?.featuredAmenities ?? ['Bãi biển riêng', 'Hồ bơi vô cực', 'Spa & Massage']
  );
  const [description, setDescription] = useState(
    'description' in (initialData || {})
      ? (initialData as HotelDetail).description
      : ''
  );
  const [website, setWebsite] = useState(
    'website' in (initialData || {})
      ? (initialData as HotelDetail).website ?? ''
      : ''
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const toggleAmenity = (item: string) => {
    setFeaturedAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Vui lòng nhập tên khách sạn');
      return;
    }
    if (!address.trim()) {
      setError('Vui lòng nhập địa chỉ chi tiết');
      return;
    }
    if (!contactPerson.trim()) {
      setError('Vui lòng nhập tên người phụ trách Sales');
      return;
    }
    if (!contactPhone.trim()) {
      setError('Vui lòng nhập số điện thoại liên hệ');
      return;
    }

    setSubmitting(true);
    setError(undefined);

    try {
      if (isEdit && initialData) {
        await onSubmit({
          id: initialData.id,
          name: name.trim(),
          star,
          fiveStarClass: star === 5 ? fiveStarClass : undefined,
          area,
          district: district.trim(),
          address: address.trim(),
          contactPerson: contactPerson.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          contractNumber: contractNumber.trim(),
          contractValidFrom,
          contractValidTo,
          featuredAmenities,
          description: description.trim(),
          website: website.trim(),
        });
      } else {
        await onSubmit({
          name: name.trim(),
          star,
          fiveStarClass: star === 5 ? fiveStarClass : undefined,
          area,
          district: district.trim(),
          address: address.trim(),
          contactPerson: contactPerson.trim(),
          contactPhone: contactPhone.trim(),
          contactEmail: contactEmail.trim(),
          contractNumber: contractNumber.trim() || `HĐ-${new Date().getFullYear()}/${name.slice(0, 4).toUpperCase()}`,
          contractValidFrom,
          contractValidTo,
          featuredAmenities,
          description: description.trim(),
          website: website.trim(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi lưu thông tin khách sạn');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh sửa Thông tin Khách sạn' : 'Thêm Khách Sạn Mới Vào Hệ Thống'}
      onClose={onClose}
      size="lg"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.errorBanner}>{error}</div>}

        <div className={styles.sectionTitle}>🏨 Thông tin cơ bản & Phân cấp sao</div>

        <Field
          label="Tên khách sạn / Resort"
          required
          placeholder="Ví dụ: Sheraton Grand Danang Resort & Convention Center"
          value={name}
          onChange={setName}
        />

        <div className={styles.row}>
          <div>
            <label className={styles.amenitiesLabel} style={{ marginBottom: '6px', display: 'block' }}>
              Xếp hạng sao *
            </label>
            <div className={styles.starOption}>
              {([3, 4, 5] as StarRating[]).map((s) => (
                <button
                  type="button"
                  key={s}
                  className={`${styles.starBtn} ${star === s ? styles.starBtnActive : ''}`}
                  onClick={() => setStar(s)}
                >
                  {s} Sao ⭐
                </button>
              ))}
            </div>
          </div>

          {star === 5 ? (
            <div>
              <label className={styles.amenitiesLabel} style={{ marginBottom: '6px', display: 'block' }}>
                Phân lớp 5 sao (Định giá tour) *
              </label>
              <select
                className={styles.selectInput}
                value={fiveStarClass}
                onChange={(e) => setFiveStarClass(e.target.value as FiveStarClass)}
              >
                <option value="international">5★ Quốc tế (InterCon, Marriott, Hyatt, Furama...)</option>
                <option value="local">5★ Địa phương (Vinpearl, FLC, Sun World...)</option>
                <option value="near-threshold">5★ Cận chuẩn (Mường Thanh Luxury, Khách sạn MICE...)</option>
              </select>
            </div>
          ) : (
            <Field
              label="Website khách sạn"
              placeholder="https://..."
              value={website}
              onChange={setWebsite}
            />
          )}
        </div>

        <div className={styles.rowThree}>
          <div>
            <label className={styles.amenitiesLabel} style={{ marginBottom: '6px', display: 'block' }}>
              Khu vực / Điểm đến *
            </label>
            <select
              className={styles.selectInput}
              value={area}
              onChange={(e) => setArea(e.target.value)}
            >
              {DESTINATIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <Field
            label="Quận / Huyện"
            placeholder="Ví dụ: Ngũ Hành Sơn"
            value={district}
            onChange={setDistrict}
          />

          {star === 5 && (
            <Field
              label="Website khách sạn"
              placeholder="https://..."
              value={website}
              onChange={setWebsite}
            />
          )}
        </div>

        <Field
          label="Địa chỉ chi tiết"
          required
          placeholder="Ví dụ: 105 Võ Nguyên Giáp, Phường Khuê Mỹ, Quận Ngũ Hành Sơn, Đà Nẵng"
          value={address}
          onChange={setAddress}
        />

        <div className={styles.sectionTitle}>👤 Người phụ trách Sales & Liên hệ</div>

        <div className={styles.rowThree}>
          <Field
            label="Người liên hệ Sales"
            required
            placeholder="Ví dụ: Mr. Hoàng Minh"
            value={contactPerson}
            onChange={setContactPerson}
          />
          <Field
            label="Số điện thoại"
            required
            placeholder="+84 236 3847 333"
            value={contactPhone}
            onChange={setContactPhone}
          />
          <Field
            label="Email công vụ"
            type="email"
            placeholder="sales@hotel.com"
            value={contactEmail}
            onChange={setContactEmail}
          />
        </div>

        <div className={styles.sectionTitle}>📄 Hợp đồng Đại lý & Hiệu lực</div>

        <div className={styles.rowThree}>
          <Field
            label="Số hợp đồng đại lý"
            placeholder="HĐ-2026/XYZ-TRAVEL"
            value={contractNumber}
            onChange={setContractNumber}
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

        <div className={styles.sectionTitle}>✨ Tiện ích nổi bật & Điểm mạnh</div>

        <div className={styles.amenitiesBox}>
          <span className={styles.amenitiesLabel}>Chọn các tiện ích nổi bật phục vụ tư vấn bán tour:</span>
          <div className={styles.amenitiesGrid}>
            {COMMON_AMENITIES.map((item) => {
              const checked = featuredAmenities.includes(item);
              return (
                <div
                  key={item}
                  className={`${styles.amenityCheck} ${checked ? styles.amenityChecked : ''}`}
                  onClick={() => toggleAmenity(item)}
                >
                  <span>{checked ? '☑' : '☐'}</span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className={styles.sectionTitle}>📝 Mô tả & Ghi chú đối tác</div>

        <div>
          <label className={styles.amenitiesLabel} style={{ marginBottom: '6px', display: 'block' }}>
            Mô tả tóm tắt đối tác
          </label>
          <textarea
            className={styles.textarea}
            placeholder="Điểm nhấn vị trí, phong cách kiến trúc, chính sách ưu đãi đặc thù..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <Modal.Footer>
          <Button variant="ghost" type="button" onClick={onClose} disabled={submitting}>
            Hủy bỏ
          </Button>
          <Button variant="primary" type="submit" disabled={submitting}>
            {submitting
              ? 'Đang lưu...'
              : isEdit
              ? 'Lưu thay đổi'
              : 'Tạo khách sạn mới'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
