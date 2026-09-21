import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button, DataTable, Badge } from '@/components';
import type { Column } from '@/components';
import type {
  HotelSummary,
  StarRating,
  FiveStarClass,
  ContractStatus,
  CreateHotelInput,
  UpdateHotelInput,
  CreateRoomTypeInput,
  UpdateRoomTypeInput,
} from '../../services/hotel.types';
import { useHotels } from '../../hooks/useHotels';
import { hotelService } from '../../services/hotel.service';
import { HotelStats } from '../../components/HotelStats';
import { HotelFormModal } from '../../components/HotelFormModal';
import { RoomTypeModal } from '../../components/RoomTypeModal';
import styles from './HotelListPage.module.css';

const DESTINATION_OPTIONS = [
  { value: 'all', label: 'Tất cả khu vực' },
  { value: 'Đà Nẵng', label: 'Đà Nẵng' },
  { value: 'Nha Trang', label: 'Nha Trang' },
  { value: 'Hà Nội', label: 'Hà Nội' },
  { value: 'Hạ Long', label: 'Hạ Long' },
  { value: 'Sa Pa', label: 'Sa Pa' },
  { value: 'Phú Quốc', label: 'Phú Quốc' },
  { value: 'Hội An', label: 'Hội An' },
];

export function HotelListPage() {
  const navigate = useNavigate();
  const {
    data,
    stats,
    loading,
    query,
    setSearch,
    setArea,
    setStar,
    setFiveStarClass,
    setContractStatus,
    setStatus,
    setQuery,
    toggleStatus,
    createHotel,
    updateHotel,
    reload,
  } = useHotels();

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingHotel, setEditingHotel] = useState<HotelSummary | null>(null);
  const [quickRoomHotelId, setQuickRoomHotelId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const handleToggleActive = async (id: string, currentStatus: boolean, name: string) => {
    try {
      await toggleStatus(id);
      showToast(`Đã ${!currentStatus ? 'kích hoạt' : 'tạm dừng'} đối tác "${name}"`);
    } catch {
      showToast('Có lỗi khi thay đổi trạng thái đối tác');
    }
  };

  const handleCreateHotel = async (input: CreateHotelInput | UpdateHotelInput) => {
    await createHotel(input as CreateHotelInput);
    showToast(`Đã thêm mới đối tác "${input.name}" vào hệ thống`);
  };

  const handleUpdateHotel = async (input: CreateHotelInput | UpdateHotelInput) => {
    await updateHotel(input as UpdateHotelInput);
    showToast(`Đã cập nhật thông tin đối tác "${input.name}"`);
  };

  const handleCreateRoom = async (input: CreateRoomTypeInput | UpdateRoomTypeInput) => {
    await hotelService.createRoomType(input as CreateRoomTypeInput);
    reload();
    showToast(`Đã thêm hạng phòng "${input.name}" thành công`);
  };

  const columns: Column<HotelSummary>[] = [
    {
      key: 'name',
      header: 'Khách sạn & Chuẩn sao',
      width: '28%',
      render: (row) => (
        <div className={styles.hotelCell}>
          <span
            className={styles.hotelName}
            onClick={() => navigate(`/hotels/${row.id}`)}
          >
            {row.name}
          </span>
          <div className={styles.hotelMeta}>
            <span className={styles.stars}>
              {'★'.repeat(row.star)}
              {'☆'.repeat(5 - row.star)}
            </span>
            <span>• {row.code}</span>
            {row.star === 5 && row.fiveStarClass && (
              <Badge
                variant={
                  row.fiveStarClass === 'international'
                    ? 'primary'
                    : row.fiveStarClass === 'local'
                    ? 'info'
                    : 'warning'
                }
                className={styles.classBadge}
              >
                {row.fiveStarClass === 'international'
                  ? '5★ Quốc tế'
                  : row.fiveStarClass === 'local'
                  ? '5★ Địa phương'
                  : '5★ Cận chuẩn'}
              </Badge>
            )}
          </div>
        </div>
      ),
    },
    {
      key: 'area',
      header: 'Khu vực & Địa chỉ',
      width: '18%',
      render: (row) => (
        <div className={styles.locationCell}>
          <span className={styles.areaTag}>📍 {row.area} {row.district ? `(${row.district})` : ''}</span>
          <span className={styles.addressSnippet} title={row.address}>
            {row.address}
          </span>
        </div>
      ),
    },
    {
      key: 'totalRoomTypes',
      header: 'Hạng phòng',
      width: '12%',
      align: 'center',
      render: (row) => (
        <div className={styles.roomsCell} style={{ alignItems: 'center' }}>
          <Badge variant="default" className={styles.roomCount}>
            {row.totalRoomTypes} hạng phòng
          </Badge>
          <span className={styles.inventoryNote}>{row.totalRooms} phòng quy mô</span>
        </div>
      ),
    },
    {
      key: 'priceSheetStatus',
      header: 'Bảng giá & Hợp đồng',
      width: '18%',
      render: (row) => {
        let badgeVariant: 'success' | 'warning' | 'danger' | 'default' = 'default';
        let badgeLabel = 'Chưa nộp giá';
        if (row.priceSheetStatus === 'approved') {
          badgeVariant = 'success';
          badgeLabel = 'Bảng giá Đã duyệt';
        } else if (row.priceSheetStatus === 'pending') {
          badgeVariant = 'warning';
          badgeLabel = 'Bảng giá Chờ duyệt';
        } else if (row.priceSheetStatus === 'returned') {
          badgeVariant = 'danger';
          badgeLabel = 'Bảng giá Cần sửa';
        }

        return (
          <div className={styles.priceSheetCell}>
            <div>
              <Badge variant={badgeVariant}>{badgeLabel}</Badge>
            </div>
            <span className={styles.contractSnippet}>
              {row.contractNumber} ({row.contractValidTo})
            </span>
            {row.contractStatus === 'expiring_soon' && (
              <span style={{ alignSelf: 'flex-start' }}>
                <Badge variant="danger">HĐ Sắp hết hạn</Badge>
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'contactPerson',
      header: 'Sales Phụ trách',
      width: '14%',
      render: (row) => (
        <div className={styles.contactCell}>
          <span className={styles.contactName}>{row.contactPerson}</span>
          <span className={styles.contactPhone}>{row.contactPhone}</span>
        </div>
      ),
    },
    {
      key: 'isActive',
      header: 'Trạng thái',
      width: '10%',
      align: 'center',
      render: (row) => (
        <button
          type="button"
          className={styles.statusToggleBtn}
          title="Nhấp để chuyển trạng thái"
          onClick={() => handleToggleActive(row.id, row.isActive, row.name)}
        >
          <Badge variant={row.isActive ? 'success' : 'default'}>
            {row.isActive ? '● Đang bán' : '○ Tạm dừng'}
          </Badge>
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '16%',
      align: 'right',
      render: (row) => (
        <div className={styles.actionCell} style={{ justifyContent: 'flex-end' }}>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/hotels/${row.id}`)}
          >
            Cấu hình
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setEditingHotel(row)}
          >
            Sửa
          </Button>
          <Button
            variant="primary"
            size="sm"
            title="Thêm hạng phòng nhanh"
            onClick={() => setQuickRoomHotelId(row.id)}
          >
            + Phòng
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div>
          <h1 className={styles.title}>
            <span>🏨</span> Quản lý Khách sạn & Đối tác Lưu trú
          </h1>
          <p className={styles.subtitle}>
            Dành cho Manager Lưu trú kiểm soát danh mục đối tác toàn quốc, xếp hạng 5 sao quốc tế / địa phương, cấu hình hạng phòng và theo dõi hợp đồng đại lý.
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowCreateModal(true)}>
          + Thêm khách sạn mới
        </Button>
      </header>

      <HotelStats stats={stats} />

      <section className={styles.filterCard}>
        <div className={styles.filterTopRow}>
          <input
            className={styles.searchInput}
            placeholder="🔍 Tìm kiếm theo tên khách sạn, địa chỉ, người liên hệ hoặc SĐT..."
            value={query.search || ''}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className={styles.filterControls}>
            <select
              className={styles.select}
              value={query.area || 'all'}
              onChange={(e) => setArea(e.target.value)}
            >
              {DESTINATION_OPTIONS.map((d) => (
                <option key={d.value} value={d.value}>
                  {d.label}
                </option>
              ))}
            </select>

            <select
              className={styles.select}
              value={query.star ? String(query.star) : 'all'}
              onChange={(e) =>
                setStar(e.target.value === 'all' ? 'all' : (Number(e.target.value) as StarRating))
              }
            >
              <option value="all">Tất cả sao ⭐</option>
              <option value="5">5 Sao ⭐⭐⭐⭐⭐</option>
              <option value="4">4 Sao ⭐⭐⭐⭐</option>
              <option value="3">3 Sao ⭐⭐⭐</option>
            </select>

            <select
              className={styles.select}
              value={query.fiveStarClass || 'all'}
              onChange={(e) => setFiveStarClass(e.target.value as FiveStarClass | 'all')}
            >
              <option value="all">Tất cả chuẩn 5★</option>
              <option value="international">5★ Quốc tế (InterCon, Furama...)</option>
              <option value="local">5★ Địa phương (Vinpearl...)</option>
              <option value="near-threshold">5★ Cận chuẩn (Mường Thanh...)</option>
            </select>

            <select
              className={styles.select}
              value={query.contractStatus || 'all'}
              onChange={(e) => setContractStatus(e.target.value as ContractStatus | 'all')}
            >
              <option value="all">Tất cả hợp đồng</option>
              <option value="active">Đang hiệu lực</option>
              <option value="expiring_soon">Sắp hết hạn (Cần tái ký)</option>
              <option value="expired">Đã hết hạn</option>
            </select>

            <select
              className={styles.select}
              value={query.status || 'all'}
              onChange={(e) => setStatus(e.target.value as 'active' | 'inactive' | 'all')}
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="active">Đang hoạt động</option>
              <option value="inactive">Tạm ngưng</option>
            </select>
          </div>
        </div>
      </section>

      <div className={styles.tableCard}>
        <DataTable<HotelSummary>
          columns={columns}
          rows={data?.items || []}
          loading={loading}
          emptyMessage="Không tìm thấy khách sạn phù hợp với tiêu chí lọc"
        />

        {data && data.total > 0 && (
          <div className={styles.pagination}>
            <span>
              Hiển thị{' '}
              <strong>
                {Math.min((data.page - 1) * data.pageSize + 1, data.total)}–
                {Math.min(data.page * data.pageSize, data.total)}
              </strong>{' '}
              trên tổng số <strong>{data.total}</strong> khách sạn
            </span>
            <div className={styles.pageControls}>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={data.page <= 1}
                onClick={() => setQuery((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
              >
                ← Trang trước
              </button>
              <span>
                Trang {data.page} / {Math.ceil(data.total / data.pageSize) || 1}
              </span>
              <button
                type="button"
                className={styles.pageBtn}
                disabled={data.page * data.pageSize >= data.total}
                onClick={() => setQuery((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
              >
                Trang sau →
              </button>
            </div>
          </div>
        )}
      </div>

      {showCreateModal && (
        <HotelFormModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateHotel}
        />
      )}

      {editingHotel && (
        <HotelFormModal
          initialData={editingHotel}
          onClose={() => setEditingHotel(null)}
          onSubmit={handleUpdateHotel}
        />
      )}

      {quickRoomHotelId && (
        <RoomTypeModal
          hotelId={quickRoomHotelId}
          onClose={() => setQuickRoomHotelId(null)}
          onSubmit={handleCreateRoom}
        />
      )}

      {toastMessage && <div className={styles.toast}>{toastMessage}</div>}
    </div>
  );
}
