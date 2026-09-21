import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button, Badge, DataTable, Spinner, Modal } from '@/components';
import type { Column } from '@/components';
import { useHotelDetail } from '../../hooks/useHotelDetail';
import type {
  RoomType,
  HotelPriceSheetSummary,
  CreateRoomTypeInput,
  UpdateRoomTypeInput,
  CreateHotelInput,
  UpdateHotelInput,
} from '../../services/hotel.types';
import { HotelFormModal } from '../../components/HotelFormModal';
import { RoomTypeModal } from '../../components/RoomTypeModal';
import styles from './HotelDetailPage.module.css';

export function HotelDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const {
    hotel,
    loading,
    error,
    updateHotel,
    createRoomType,
    updateRoomType,
    deleteRoomType,
    toggleRoomTypeStatus,
  } = useHotelDetail(id);

  const [activeTab, setActiveTab] = useState<'rooms' | 'priceSheets' | 'policies'>('rooms');
  const [showEditHotelModal, setShowEditHotelModal] = useState(false);
  const [showRoomModal, setShowRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<RoomType | null>(null);
  const [deletingRoomId, setDeletingRoomId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <Spinner text="Đang tải thông tin chi tiết khách sạn..." />
      </div>
    );
  }

  if (error || !hotel) {
    return (
      <div className={styles.page}>
        <button type="button" className={styles.backBtn} onClick={() => navigate('/hotels')}>
          ← Quay lại danh sách khách sạn
        </button>
        <div style={{ padding: 'var(--space-6)', textAlign: 'center' }}>
          <p style={{ color: 'var(--color-danger)', fontSize: 'var(--text-lg)', fontWeight: 600 }}>
            {error || 'Không tìm thấy thông tin khách sạn'}
          </p>
          <Button variant="secondary" onClick={() => navigate('/hotels')}>
            Về danh sách
          </Button>
        </div>
      </div>
    );
  }

  const handleCreateRoom = async (input: CreateRoomTypeInput | UpdateRoomTypeInput) => {
    await createRoomType(input as CreateRoomTypeInput);
    showToast(`Đã thêm hạng phòng "${input.name}"`);
  };

  const handleUpdateRoom = async (input: CreateRoomTypeInput | UpdateRoomTypeInput) => {
    await updateRoomType(input as UpdateRoomTypeInput);
    showToast(`Đã cập nhật hạng phòng "${input.name}"`);
  };

  const handleDeleteRoom = async () => {
    if (!deletingRoomId) return;
    try {
      await deleteRoomType(hotel.id, deletingRoomId);
      showToast('Đã xóa hạng phòng thành công');
      setDeletingRoomId(null);
    } catch {
      showToast('Có lỗi khi xóa hạng phòng');
    }
  };

  const handleToggleRoomStatus = async (room: RoomType) => {
    try {
      await toggleRoomTypeStatus(hotel.id, room.id);
      showToast(`Đã ${!room.isActive ? 'mở bán lại' : 'tạm ngưng'} hạng phòng "${room.name}"`);
    } catch {
      showToast('Có lỗi khi thay đổi trạng thái hạng phòng');
    }
  };

  const handleUpdateHotel = async (input: CreateHotelInput | UpdateHotelInput) => {
    await updateHotel(input as UpdateHotelInput);
    showToast('Đã cập nhật thông tin khách sạn thành công');
  };

  // Columns for Price Sheets table inside Tab 2
  const sheetColumns: Column<HotelPriceSheetSummary>[] = [
    {
      key: 'sheetCode',
      header: 'Mã bảng giá',
      width: '16%',
      render: (row) => (
        <span style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{row.sheetCode}</span>
      ),
    },
    {
      key: 'seasonName',
      header: 'Mùa & Năm áp dụng',
      width: '28%',
      render: (row) => (
        <div>
          <div style={{ fontWeight: 600, color: 'var(--color-ink)' }}>{row.seasonName}</div>
          <div style={{ fontSize: '11px', color: 'var(--color-muted)' }}>
            {row.seasonType === 'peak' ? '🔥 Cao điểm' : '🍃 Thấp điểm'} ({row.seasonYear})
          </div>
        </div>
      ),
    },
    {
      key: 'totalRooms',
      header: 'Hạng phòng',
      width: '14%',
      align: 'center',
      render: (row) => (
        <Badge variant="default">
          {row.totalRooms} hạng phòng {row.offerCount ? `(${row.offerCount} offer)` : ''}
        </Badge>
      ),
    },
    {
      key: 'submittedBy',
      header: 'Nhân sự nộp',
      width: '18%',
      render: (row) => (
        <div style={{ fontSize: 'var(--text-xs)' }}>
          <div style={{ fontWeight: 500, color: 'var(--color-ink)' }}>{row.submittedBy}</div>
          <div style={{ color: 'var(--color-muted)', fontSize: '11px' }}>
            {new Date(row.submittedAt).toLocaleDateString('vi-VN')}
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái duyệt',
      width: '14%',
      render: (row) => {
        let variant: 'success' | 'warning' | 'danger' | 'default' = 'default';
        let text = 'Bản nháp';
        if (row.status === 'approved') {
          variant = 'success';
          text = 'Đã phê duyệt';
        } else if (row.status === 'pending') {
          variant = 'warning';
          text = 'Chờ duyệt';
        } else if (row.status === 'returned') {
          variant = 'danger';
          text = 'Yêu cầu sửa';
        }
        return <Badge variant={variant}>{text}</Badge>;
      },
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '10%',
      align: 'right',
      render: (row) => (
        <Button
          variant={row.status === 'pending' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => navigate(`/approval/${row.id}`)}
        >
          {row.status === 'pending' ? 'Duyệt ngay →' : 'Chi tiết'}
        </Button>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <div className={styles.topBar}>
        <button type="button" className={styles.backBtn} onClick={() => navigate('/hotels')}>
          ← Quay lại danh sách đối tác lưu trú
        </button>
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
          Mã định danh: <code>{hotel.code}</code>
        </span>
      </div>

      <header className={styles.headerCard}>
        <div className={styles.headerMain}>
          <div className={styles.hotelTitleArea}>
            <div className={styles.titleRow}>
              <h1 className={styles.hotelName}>{hotel.name}</h1>
              <span className={styles.stars}>
                {'★'.repeat(hotel.star)}
                {'☆'.repeat(5 - hotel.star)}
              </span>
              {hotel.star === 5 && hotel.fiveStarClass && (
                <Badge
                  variant={
                    hotel.fiveStarClass === 'international'
                      ? 'primary'
                      : hotel.fiveStarClass === 'local'
                      ? 'info'
                      : 'warning'
                  }
                >
                  {hotel.fiveStarClass === 'international'
                    ? '5★ Quốc tế'
                    : hotel.fiveStarClass === 'local'
                    ? '5★ Địa phương'
                    : '5★ Cận chuẩn'}
                </Badge>
              )}
              <Badge variant={hotel.isActive ? 'success' : 'default'}>
                {hotel.isActive ? '● Đang hợp tác' : '○ Tạm dừng'}
              </Badge>
            </div>

            <div className={styles.hotelMetaRow}>
              <span>📍 {hotel.address}</span>
              <span>•</span>
              <span>👤 {hotel.contactPerson} ({hotel.contactPhone})</span>
              <span>•</span>
              <span>✉️ {hotel.contactEmail}</span>
              {hotel.website && (
                <>
                  <span>•</span>
                  <a
                    href={hotel.website}
                    target="_blank"
                    rel="noreferrer"
                    style={{ color: 'var(--color-primary)', textDecoration: 'none' }}
                  >
                    🌐 Website chính thức
                  </a>
                </>
              )}
            </div>

            <p style={{ margin: 'var(--space-2) 0 0 0', fontSize: 'var(--text-sm)', color: 'var(--color-ink-soft)', lineHeight: 1.5 }}>
              {hotel.description}
            </p>

            <div className={styles.amenitiesTagList}>
              {hotel.featuredAmenities.map((am) => (
                <span key={am} className={styles.amenityPill}>
                  ✓ {am}
                </span>
              ))}
            </div>
          </div>

          <div className={styles.headerActions}>
            <Button
              variant="secondary"
              onClick={() => setShowEditHotelModal(true)}
            >
              ✏️ Sửa khách sạn
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setEditingRoom(null);
                setShowRoomModal(true);
              }}
            >
              ➕ Thêm hạng phòng
            </Button>
          </div>
        </div>

        <div className={styles.quickStatsRow}>
          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Hợp đồng đại lý</span>
            <span className={styles.quickStatVal}>{hotel.contractNumber}</span>
          </div>
          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Thời hạn hiệu lực</span>
            <span className={styles.quickStatVal}>
              {hotel.contractValidFrom} — {hotel.contractValidTo}
            </span>
          </div>
          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Giờ nhận / trả phòng</span>
            <span className={styles.quickStatVal}>
              {hotel.checkInTime} / {hotel.checkOutTime}
            </span>
          </div>
          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Tổng quy mô phòng</span>
            <span className={styles.quickStatVal}>{hotel.totalRooms} phòng</span>
          </div>
          <div className={styles.quickStatItem}>
            <span className={styles.quickStatLabel}>Hạng phòng cấu hình</span>
            <span className={styles.quickStatVal}>
              {hotel.roomTypes.length} hạng phòng
            </span>
          </div>
        </div>
      </header>

      {/* Tabs Bar */}
      <div className={styles.tabsContainer}>
        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'rooms' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('rooms')}
        >
          <span>🛏️ Cấu hình Hạng phòng</span>
          <span className={styles.tabBadge}>{hotel.roomTypes.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'priceSheets' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('priceSheets')}
        >
          <span>📝 Bảng giá theo Mùa</span>
          <span className={styles.tabBadge}>{hotel.priceSheets.length}</span>
        </button>

        <button
          type="button"
          className={`${styles.tabBtn} ${activeTab === 'policies' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('policies')}
        >
          <span>⚖️ Hợp đồng & Chính sách</span>
        </button>
      </div>

      {/* Tab 1: Room Types */}
      {activeTab === 'rooms' && (
        <section className={styles.tabContent}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Danh sách Hạng phòng đã cấu hình</h2>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                Thiết lập tiêu chuẩn sức chứa, loại giường và số phòng allotment giữ chỗ cho các tour.
              </span>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setEditingRoom(null);
                setShowRoomModal(true);
              }}
            >
              + Thêm hạng phòng mới
            </Button>
          </div>

          {hotel.roomTypes.length === 0 ? (
            <div
              style={{
                backgroundColor: 'var(--color-surface)',
                border: '1px dashed var(--color-line)',
                borderRadius: 'var(--radius-md)',
                padding: 'var(--space-8)',
                textAlign: 'center',
              }}
            >
              <p style={{ color: 'var(--color-muted)', margin: '0 0 var(--space-3) 0' }}>
                Khách sạn chưa được cấu hình hạng phòng nào.
              </p>
              <Button
                variant="primary"
                onClick={() => {
                  setEditingRoom(null);
                  setShowRoomModal(true);
                }}
              >
                + Thêm hạng phòng đầu tiên
              </Button>
            </div>
          ) : (
            <div className={styles.roomsGrid}>
              {hotel.roomTypes.map((room) => (
                <div
                  key={room.id}
                  className={`${styles.roomCard} ${!room.isActive ? styles.roomCardInactive : ''}`}
                >
                  <div>
                    <div className={styles.roomCardHeader}>
                      <div className={styles.roomNameArea}>
                        <span className={styles.roomCode}>{room.code}</span>
                        <h3 className={styles.roomTitle}>{room.name}</h3>
                      </div>
                      <Badge variant={room.isActive ? 'success' : 'default'}>
                        {room.isActive ? 'Đang bán' : 'Tạm ngưng'}
                      </Badge>
                    </div>

                    <div className={styles.roomSpecsGrid} style={{ marginTop: 'var(--space-3)' }}>
                      <div className={styles.roomSpecItem}>
                        <span className={styles.roomSpecLabel}>Sức chứa</span>
                        <span className={styles.roomSpecVal}>
                          👥 {room.capacityAdults} Lớn {room.capacityChildren > 0 ? `+ ${room.capacityChildren} Trẻ` : ''}
                        </span>
                      </div>
                      <div className={styles.roomSpecItem}>
                        <span className={styles.roomSpecLabel}>Diện tích</span>
                        <span className={styles.roomSpecVal}>📐 {room.roomSizeM2} m²</span>
                      </div>
                      <div className={styles.roomSpecItem}>
                        <span className={styles.roomSpecLabel}>Loại giường</span>
                        <span className={styles.roomSpecVal}>🛏️ {room.bedType}</span>
                      </div>
                      <div className={styles.roomSpecItem}>
                        <span className={styles.roomSpecLabel}>Allotment</span>
                        <span className={styles.roomSpecVal} style={{ color: 'var(--color-primary)' }}>
                          🔒 {room.allotment} phòng/ngày
                        </span>
                      </div>
                    </div>

                    {room.description && (
                      <p className={styles.roomDesc} style={{ marginTop: 'var(--space-2)' }}>
                        {room.description}
                      </p>
                    )}

                    <div className={styles.roomAmenities} style={{ marginTop: 'var(--space-3)' }}>
                      {room.amenities.map((am) => (
                        <span key={am} className={styles.roomAmenityTag}>
                          • {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className={styles.roomCardFooter}>
                    <button
                      type="button"
                      style={{
                        background: 'none',
                        border: 'none',
                        color: room.isActive ? 'var(--color-muted)' : 'var(--color-success)',
                        cursor: 'pointer',
                        fontSize: 'var(--text-xs)',
                        fontWeight: 600,
                        padding: 0,
                      }}
                      onClick={() => handleToggleRoomStatus(room)}
                    >
                      {room.isActive ? 'Tạm dừng bán' : 'Mở bán lại'}
                    </button>

                    <div className={styles.roomActions}>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          setEditingRoom(room);
                          setShowRoomModal(true);
                        }}
                      >
                        Sửa
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        style={{ color: 'var(--color-danger)' }}
                        onClick={() => setDeletingRoomId(room.id)}
                      >
                        Xóa
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Tab 2: Price Sheets */}
      {activeTab === 'priceSheets' && (
        <section className={styles.tabContent}>
          <div className={styles.sectionHeader}>
            <div>
              <h2 className={styles.sectionTitle}>Các Bảng Giá Đã Khởi Tạo Theo Mùa</h2>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--color-muted)' }}>
                Manager xem xét, kiểm tra đối chiếu và chuyển hướng sang module duyệt giá trực tiếp.
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate('/approval')}
            >
              Vào hàng đợi phê duyệt →
            </Button>
          </div>

          <div style={{ backgroundColor: 'var(--color-surface)', borderRadius: 'var(--radius-md)', border: '1px solid var(--color-line)', overflow: 'hidden' }}>
            <DataTable<HotelPriceSheetSummary>
              columns={sheetColumns}
              rows={hotel.priceSheets}
              emptyMessage="Khách sạn chưa có bảng giá theo mùa nào được tạo."
            />
          </div>
        </section>
      )}

      {/* Tab 3: Contract & Policies */}
      {activeTab === 'policies' && (
        <section className={styles.tabContent}>
          <div className={styles.policiesGrid}>
            {/* Card 1: Hợp đồng đại lý */}
            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>
                <span>📑</span> Hợp đồng Đại lý Du lịch
              </h3>

              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Số văn bản HĐ:</span>
                <span className={styles.policyVal}>{hotel.contractNumber}</span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Thời hạn hợp đồng:</span>
                <span className={styles.policyVal}>
                  {hotel.contractValidFrom} đến {hotel.contractValidTo}
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Tình trạng hợp đồng:</span>
                <Badge
                  variant={
                    hotel.contractStatus === 'active'
                      ? 'success'
                      : hotel.contractStatus === 'expiring_soon'
                      ? 'danger'
                      : 'default'
                  }
                >
                  {hotel.contractStatus === 'active'
                    ? 'Đang có hiệu lực'
                    : hotel.contractStatus === 'expiring_soon'
                    ? 'Sắp hết hạn (cần gia hạn)'
                    : 'Đã hết hạn'}
                </Badge>
              </div>

              {hotel.contracts.map((c) => (
                <div key={c.id} className={styles.pdfCard} style={{ marginTop: 'var(--space-2)' }}>
                  <span className={styles.pdfIcon}>📄</span>
                  <div className={styles.pdfDetails}>
                    <span className={styles.pdfName}>{c.fileName || 'Hop_dong_doi_tac.pdf'}</span>
                    <span className={styles.pdfSize}>{c.fileSize || '2.5 MB'} • Ký ngày {c.signedDate}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => alert(`Mô phỏng: Đang tải xuống tài liệu "${c.fileName}"`)}
                  >
                    Tải về
                  </Button>
                </div>
              ))}
            </div>

            {/* Card 2: Chính sách phụ thu */}
            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>
                <span>💰</span> Biểu Phí Phụ Thu Quy Định
              </h3>

              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Phụ thu cuối tuần:</span>
                <span className={styles.policyVal}>
                  +{hotel.surchargePolicies.weekendPercent ?? 15}% giá phòng
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Giường phụ (Extra bed):</span>
                <span className={styles.policyVal}>
                  {hotel.surchargePolicies.extraBedPrice
                    ? `${hotel.surchargePolicies.extraBedPrice.toLocaleString('vi-VN')} VND / đêm`
                    : 'Theo quy định'}
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Phụ thu trẻ em (6-11 tuổi):</span>
                <span className={styles.policyVal}>
                  {hotel.surchargePolicies.childSurchargePrice
                    ? `${hotel.surchargePolicies.childSurchargePrice.toLocaleString('vi-VN')} VND / trẻ`
                    : 'Miễn phí dưới 6 tuổi'}
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Phụ thu giai đoạn Lễ Tết:</span>
                <span className={styles.policyVal}>
                  {hotel.surchargePolicies.holidaySurchargePrice
                    ? `+${hotel.surchargePolicies.holidaySurchargePrice.toLocaleString('vi-VN')} VND / phòng`
                    : 'Theo công văn'}
                </span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Giá ăn sáng phát sinh:</span>
                <span className={styles.policyVal}>
                  {hotel.surchargePolicies.breakfastPrice
                    ? `${hotel.surchargePolicies.breakfastPrice.toLocaleString('vi-VN')} VND / suất`
                    : 'Bao gồm trong giá phòng'}
                </span>
              </div>
            </div>

            {/* Card 3: Chính sách hủy & Giờ giấc */}
            <div className={styles.policyCard}>
              <h3 className={styles.policyCardTitle}>
                <span>⏱️</span> Quy Định Nhận Phòng & Hủy Đặt
              </h3>

              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Giờ nhận phòng (Check-in):</span>
                <span className={styles.policyVal}>{hotel.checkInTime}</span>
              </div>
              <div className={styles.policyRow}>
                <span className={styles.policyKey}>Giờ trả phòng (Check-out):</span>
                <span className={styles.policyVal}>{hotel.checkOutTime}</span>
              </div>
              <div style={{ marginTop: 'var(--space-2)' }}>
                <span className={styles.policyKey} style={{ display: 'block', marginBottom: 'var(--space-1)', fontWeight: 600 }}>
                  Chính sách phạt hủy phòng:
                </span>
                <p style={{ fontSize: 'var(--text-xs)', color: 'var(--color-ink-soft)', lineHeight: 1.5, margin: 0 }}>
                  {hotel.cancellationPolicy}
                </p>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Modals */}
      {showEditHotelModal && (
        <HotelFormModal
          initialData={hotel}
          onClose={() => setShowEditHotelModal(false)}
          onSubmit={handleUpdateHotel}
        />
      )}

      {showRoomModal && (
        <RoomTypeModal
          hotelId={hotel.id}
          initialData={editingRoom || undefined}
          onClose={() => {
            setShowRoomModal(false);
            setEditingRoom(null);
          }}
          onSubmit={editingRoom ? handleUpdateRoom : handleCreateRoom}
        />
      )}

      {deletingRoomId && (
        <Modal
          title="Xác nhận xóa hạng phòng"
          onClose={() => setDeletingRoomId(null)}
          size="sm"
        >
          <p style={{ margin: 0, fontSize: 'var(--text-sm)', color: 'var(--color-ink)' }}>
            Bạn có chắc chắn muốn xóa hạng phòng này khỏi cấu hình khách sạn không? Thao tác này sẽ không thể khôi phục.
          </p>
          <Modal.Footer>
            <Button variant="ghost" onClick={() => setDeletingRoomId(null)}>
              Hủy bỏ
            </Button>
            <Button variant="danger" onClick={handleDeleteRoom}>
              Xác nhận xóa
            </Button>
          </Modal.Footer>
        </Modal>
      )}

      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}
    </div>
  );
}
