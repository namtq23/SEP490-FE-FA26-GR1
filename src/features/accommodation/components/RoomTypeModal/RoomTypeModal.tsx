import { useState } from 'react';
import { Modal, Field, Button } from '@/components';
import type {
  RoomType,
  CreateRoomTypeInput,
  UpdateRoomTypeInput,
} from '../../services/hotel.types';
import styles from './RoomTypeModal.module.css';

export interface RoomTypeModalProps {
  hotelId: string;
  initialData?: RoomType;
  onClose: () => void;
  onSubmit: (data: CreateRoomTypeInput | UpdateRoomTypeInput) => Promise<void>;
}

const COMMON_ROOM_AMENITIES = [
  'Ban công riêng',
  'Hướng trực diện biển',
  'Hướng phố',
  'Hướng vườn',
  'Bồn tắm nằm cao cấp',
  'Bồn tắm đứng vòi sen tăng áp',
  'Bồn sục Jacuzzi',
  'Hồ bơi riêng biệt lập',
  'Phòng khách độc lập',
  'Bếp nấu ăn & bàn tiệc',
  'Minibar & Máy pha trà',
  'Máy pha cà phê Nespresso',
  'Bàn làm việc tiện nghi',
  'Áo choàng tắm & dép đi trong phòng',
  'Két sắt điện tử an toàn',
  'Loa Bluetooth / TV thông minh',
];

const BED_TYPES = [
  '1 Giường King siêu lớn',
  '1 Giường King hoặc 2 Giường đơn (Twin)',
  '2 Giường đôi lớn (Queen)',
  '1 Giường King + 1 Sofa bed',
  '2 Giường King (2 phòng ngủ)',
  '3 Giường King (3 phòng ngủ)',
];

export function RoomTypeModal({
  hotelId,
  initialData,
  onClose,
  onSubmit,
}: RoomTypeModalProps) {
  const isEdit = Boolean(initialData);

  const [code, setCode] = useState(initialData?.code ?? '');
  const [name, setName] = useState(initialData?.name ?? '');
  const [capacityAdults, setCapacityAdults] = useState<number>(
    initialData?.capacityAdults ?? 2
  );
  const [capacityChildren, setCapacityChildren] = useState<number>(
    initialData?.capacityChildren ?? 1
  );
  const [bedType, setBedType] = useState(
    initialData?.bedType ?? '1 Giường King hoặc 2 Giường đơn (Twin)'
  );
  const [roomSizeM2, setRoomSizeM2] = useState<number>(initialData?.roomSizeM2 ?? 35);
  const [allotment, setAllotment] = useState<number>(initialData?.allotment ?? 10);
  const [amenities, setAmenities] = useState<string[]>(
    initialData?.amenities ?? ['Ban công riêng', 'Bồn tắm nằm cao cấp', 'Minibar & Máy pha trà']
  );
  const [description, setDescription] = useState(initialData?.description ?? '');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>();

  const toggleAmenity = (item: string) => {
    setAmenities((prev) =>
      prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      setError('Vui lòng nhập mã hạng phòng (ví dụ: DLX-OCN)');
      return;
    }
    if (!name.trim()) {
      setError('Vui lòng nhập tên hạng phòng (ví dụ: Deluxe Ocean View)');
      return;
    }
    if (capacityAdults < 1) {
      setError('Sức chứa người lớn tối thiểu là 1 người');
      return;
    }

    setSubmitting(true);
    setError(undefined);

    try {
      if (isEdit && initialData) {
        await onSubmit({
          id: initialData.id,
          hotelId,
          code: code.trim().toUpperCase(),
          name: name.trim(),
          capacityAdults: Number(capacityAdults),
          capacityChildren: Number(capacityChildren),
          bedType,
          roomSizeM2: Number(roomSizeM2),
          allotment: Number(allotment),
          amenities,
          description: description.trim(),
        });
      } else {
        await onSubmit({
          hotelId,
          code: code.trim().toUpperCase(),
          name: name.trim(),
          capacityAdults: Number(capacityAdults),
          capacityChildren: Number(capacityChildren),
          bedType,
          roomSizeM2: Number(roomSizeM2),
          allotment: Number(allotment),
          amenities,
          description: description.trim(),
        });
      }
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Có lỗi khi lưu hạng phòng');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={isEdit ? 'Chỉnh sửa Cấu hình Hạng phòng' : 'Thêm Hạng Phòng Mới Cho Khách Sạn'}
      onClose={onClose}
      size="md"
    >
      <form onSubmit={handleSubmit} className={styles.form}>
        {error && <div className={styles.errorBanner}>{error}</div>}

        <div className={styles.row}>
          <Field
            label="Mã hạng phòng (Code)"
            required
            placeholder="Ví dụ: DLX-OCN"
            value={code}
            onChange={setCode}
            hint="Mã viết tắt viết hoa"
          />
          <Field
            label="Tên hạng phòng"
            required
            placeholder="Ví dụ: Deluxe Ocean View"
            value={name}
            onChange={setName}
          />
        </div>

        <div className={styles.row}>
          <div>
            <label className={styles.label}>Loại giường cấu hình *</label>
            <select
              className={styles.selectInput}
              value={bedType}
              onChange={(e) => setBedType(e.target.value)}
            >
              {BED_TYPES.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className={styles.label}>Diện tích phòng (m²)</label>
            <input
              type="number"
              min={15}
              max={1000}
              className={styles.numberInput}
              value={roomSizeM2}
              onChange={(e) => setRoomSizeM2(Number(e.target.value))}
            />
          </div>
        </div>

        <div className={styles.rowThree}>
          <div>
            <label className={styles.label}>Người lớn chuẩn *</label>
            <input
              type="number"
              min={1}
              max={20}
              className={styles.numberInput}
              value={capacityAdults}
              onChange={(e) => setCapacityAdults(Number(e.target.value))}
            />
          </div>
          <div>
            <label className={styles.label}>Trẻ em tối đa</label>
            <input
              type="number"
              min={0}
              max={10}
              className={styles.numberInput}
              value={capacityChildren}
              onChange={(e) => setCapacityChildren(Number(e.target.value))}
            />
          </div>
          <div>
            <label className={styles.label}>Allotment (Phòng/ngày)</label>
            <input
              type="number"
              min={0}
              max={500}
              className={styles.numberInput}
              value={allotment}
              onChange={(e) => setAllotment(Number(e.target.value))}
            />
          </div>
        </div>

        <div className={styles.amenitiesBox}>
          <span className={styles.label}>Tiện nghi & Đặc trưng phòng:</span>
          <div className={styles.amenitiesGrid}>
            {COMMON_ROOM_AMENITIES.map((item) => {
              const active = amenities.includes(item);
              return (
                <div
                  key={item}
                  className={`${styles.amenityItem} ${active ? styles.amenityActive : ''}`}
                  onClick={() => toggleAmenity(item)}
                >
                  <span>{active ? '☑' : '☐'}</span>
                  <span>{item}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div>
          <label className={styles.label}>Mô tả chi tiết hạng phòng</label>
          <textarea
            className={styles.textarea}
            placeholder="Mô tả tầm nhìn, nội thất, thiết bị phòng..."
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
              ? 'Cập nhật hạng phòng'
              : 'Thêm hạng phòng'}
          </Button>
        </Modal.Footer>
      </form>
    </Modal>
  );
}
