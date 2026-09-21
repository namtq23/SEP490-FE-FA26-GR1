import type { Id, Paginated } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type {
  HotelService,
  HotelQuery,
  HotelSummary,
  HotelDetail,
  HotelOverviewStats,
  CreateHotelInput,
  UpdateHotelInput,
  CreateRoomTypeInput,
  UpdateRoomTypeInput,
  RoomType,
} from './hotel.types';
import { hotelFixtures } from '../mocks/hotels.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));

// Khởi tạo bản sao in-memory dữ liệu
const db: HotelDetail[] = JSON.parse(JSON.stringify(hotelFixtures));

export const hotelMockService: HotelService = {
  async getHotels(query: HotelQuery = {}): Promise<Paginated<HotelSummary>> {
    await delay();
    const {
      page = 1,
      pageSize = 10,
      search = '',
      area = 'all',
      star = 'all',
      fiveStarClass = 'all',
      contractStatus = 'all',
      status = 'all',
    } = query;

    let filtered = [...db];

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (h) =>
          h.name.toLowerCase().includes(q) ||
          h.code.toLowerCase().includes(q) ||
          h.address.toLowerCase().includes(q) ||
          h.area.toLowerCase().includes(q) ||
          h.contactPerson.toLowerCase().includes(q) ||
          h.contactPhone.includes(q)
      );
    }

    if (area && area !== 'all') {
      filtered = filtered.filter((h) => h.area.toLowerCase() === area.toLowerCase());
    }

    if (star && star !== 'all') {
      filtered = filtered.filter((h) => h.star === Number(star));
    }

    if (fiveStarClass && fiveStarClass !== 'all') {
      filtered = filtered.filter((h) => h.fiveStarClass === fiveStarClass);
    }

    if (contractStatus && contractStatus !== 'all') {
      filtered = filtered.filter((h) => h.contractStatus === contractStatus);
    }

    if (status && status !== 'all') {
      const isActiveTarget = status === 'active';
      filtered = filtered.filter((h) => h.isActive === isActiveTarget);
    }

    // Sắp xếp: Khách sạn hoạt động lên đầu, 5 sao lên đầu, tên A-Z
    filtered.sort((a, b) => {
      if (a.isActive && !b.isActive) return -1;
      if (!a.isActive && b.isActive) return 1;
      if (b.star !== a.star) return b.star - a.star;
      return a.name.localeCompare(b.name, 'vi');
    });

    const start = (page - 1) * pageSize;
    const items: HotelSummary[] = filtered.slice(start, start + pageSize).map((h) => ({
      id: h.id,
      code: h.code,
      name: h.name,
      star: h.star,
      fiveStarClass: h.fiveStarClass,
      area: h.area,
      district: h.district,
      address: h.address,
      contactPerson: h.contactPerson,
      contactPhone: h.contactPhone,
      contactEmail: h.contactEmail,
      totalRoomTypes: h.roomTypes.length,
      totalRooms: h.totalRooms,
      contractNumber: h.contractNumber,
      contractValidFrom: h.contractValidFrom,
      contractValidTo: h.contractValidTo,
      contractStatus: h.contractStatus,
      priceSheetStatus: h.priceSheetStatus,
      activePriceSheetsCount: h.activePriceSheetsCount,
      isActive: h.isActive,
      featuredAmenities: h.featuredAmenities,
      thumbnailUrl: h.thumbnailUrl,
    }));

    return {
      items,
      total: filtered.length,
      page,
      pageSize,
    };
  },

  async getHotelStats(): Promise<HotelOverviewStats> {
    await delay(150);
    const totalHotels = db.length;
    const fiveStarHotels = db.filter((h) => h.star === 5);
    const fiveStarCount = fiveStarHotels.length;
    const fiveStarInternational = fiveStarHotels.filter((h) => h.fiveStarClass === 'international').length;
    const fiveStarLocal = fiveStarHotels.filter((h) => h.fiveStarClass === 'local').length;
    const fiveStarNearThreshold = fiveStarHotels.filter((h) => h.fiveStarClass === 'near-threshold').length;
    const totalRoomTypes = db.reduce((acc, h) => acc + h.roomTypes.length, 0);
    const hotelsWithApprovedSheet = db.filter((h) => h.priceSheetStatus === 'approved').length;
    const priceCoveragePercent = totalHotels > 0 ? Math.round((hotelsWithApprovedSheet / totalHotels) * 100) : 0;
    const expiringContractsCount = db.filter((h) => h.contractStatus === 'expiring_soon').length;
    const activeHotelsCount = db.filter((h) => h.isActive).length;

    return {
      totalHotels,
      fiveStarCount,
      fiveStarInternational,
      fiveStarLocal,
      fiveStarNearThreshold,
      totalRoomTypes,
      priceCoveragePercent,
      expiringContractsCount,
      activeHotelsCount,
    };
  },

  async getHotelDetail(id: Id): Promise<HotelDetail> {
    await delay();
    const found = db.find((h) => h.id === id);
    if (!found) {
      throw new Error(`Không tìm thấy thông tin khách sạn với mã "${id}"`);
    }
    return JSON.parse(JSON.stringify(found));
  },

  async createHotel(input: CreateHotelInput): Promise<HotelDetail> {
    await delay();
    const newId = `h-${Date.now().toString(36)}`;
    const randomCodeNum = Math.floor(10 + Math.random() * 90);
    const code = `HTL-${input.name.slice(0, 3).toUpperCase()}-${randomCodeNum}`;

    const newHotel: HotelDetail = {
      id: newId,
      code,
      name: input.name,
      star: input.star,
      fiveStarClass: input.star === 5 ? (input.fiveStarClass ?? 'international') : undefined,
      area: input.area,
      district: input.district,
      address: input.address,
      contactPerson: input.contactPerson,
      contactPhone: input.contactPhone,
      contactEmail: input.contactEmail,
      totalRoomTypes: 0,
      totalRooms: 100,
      contractNumber: input.contractNumber,
      contractValidFrom: input.contractValidFrom,
      contractValidTo: input.contractValidTo,
      contractStatus: 'active',
      priceSheetStatus: 'none',
      activePriceSheetsCount: 0,
      isActive: true,
      featuredAmenities: input.featuredAmenities || ['Wi-Fi miễn phí', 'Hồ bơi', 'Ăn sáng buffet'],
      description: input.description || 'Đối tác lưu trú mới ký kết thỏa thuận hợp tác thương mại.',
      website: input.website || '',
      checkInTime: input.checkInTime || '14:00',
      checkOutTime: input.checkOutTime || '12:00',
      cancellationPolicy: 'Miễn phí hủy trước 07 ngày làm việc.',
      surchargePolicies: {
        weekendPercent: 10,
        extraBedPrice: 600000,
        childSurchargePrice: 250000,
        holidaySurchargePrice: 800000,
        breakfastPrice: 300000,
      },
      roomTypes: [],
      priceSheets: [],
      contracts: [
        {
          id: `c-${Date.now()}`,
          contractNumber: input.contractNumber,
          title: `Hợp đồng Hợp tác Đại lý Du lịch ${new Date().getFullYear()}`,
          validFrom: input.contractValidFrom,
          validTo: input.contractValidTo,
          status: 'active',
          signedDate: new Date().toISOString().split('T')[0],
          fileName: `${input.name.replace(/\s+/g, '_')}_Contract.pdf`,
          fileSize: '2.1 MB',
        },
      ],
    };

    db.unshift(newHotel);
    return JSON.parse(JSON.stringify(newHotel));
  },

  async updateHotel(input: UpdateHotelInput): Promise<HotelDetail> {
    await delay();
    const index = db.findIndex((h) => h.id === input.id);
    if (index === -1) {
      throw new Error(`Không tìm thấy khách sạn với mã "${input.id}" để cập nhật`);
    }

    const current = db[index];
    const updated: HotelDetail = {
      ...current,
      ...input,
      fiveStarClass:
        input.star === 5
          ? (input.fiveStarClass ?? current.fiveStarClass ?? 'international')
          : undefined,
    };

    db[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  async toggleHotelStatus(id: Id): Promise<{ id: Id; isActive: boolean }> {
    await delay(200);
    const index = db.findIndex((h) => h.id === id);
    if (index === -1) {
      throw new Error(`Không tìm thấy khách sạn "${id}"`);
    }
    db[index].isActive = !db[index].isActive;
    return { id, isActive: db[index].isActive };
  },

  async deleteHotel(id: Id): Promise<{ success: boolean }> {
    await delay(200);
    const index = db.findIndex((h) => h.id === id);
    if (index === -1) {
      throw new Error(`Không tìm thấy khách sạn "${id}" để xóa`);
    }
    db.splice(index, 1);
    return { success: true };
  },

  async createRoomType(input: CreateRoomTypeInput): Promise<RoomType> {
    await delay();
    const hotel = db.find((h) => h.id === input.hotelId);
    if (!hotel) {
      throw new Error(`Không tìm thấy khách sạn "${input.hotelId}"`);
    }

    const now = new Date().toISOString();
    const newRoom: RoomType = {
      id: `rt-${Date.now().toString(36)}`,
      hotelId: input.hotelId,
      code: input.code.toUpperCase(),
      name: input.name,
      capacityAdults: input.capacityAdults,
      capacityChildren: input.capacityChildren,
      bedType: input.bedType,
      roomSizeM2: input.roomSizeM2,
      allotment: input.allotment,
      amenities: input.amenities,
      description: input.description,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    hotel.roomTypes.push(newRoom);
    hotel.totalRoomTypes = hotel.roomTypes.length;

    return JSON.parse(JSON.stringify(newRoom));
  },

  async updateRoomType(input: UpdateRoomTypeInput): Promise<RoomType> {
    await delay();
    const hotel = db.find((h) => h.id === input.hotelId);
    if (!hotel) {
      throw new Error(`Không tìm thấy khách sạn "${input.hotelId}"`);
    }

    const roomIndex = hotel.roomTypes.findIndex((r) => r.id === input.id);
    if (roomIndex === -1) {
      throw new Error(`Không tìm thấy hạng phòng "${input.id}"`);
    }

    const current = hotel.roomTypes[roomIndex];
    const updated: RoomType = {
      ...current,
      ...input,
      code: input.code ? input.code.toUpperCase() : current.code,
      updatedAt: new Date().toISOString(),
    };

    hotel.roomTypes[roomIndex] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  async deleteRoomType(hotelId: Id, roomTypeId: Id): Promise<{ success: boolean }> {
    await delay(200);
    const hotel = db.find((h) => h.id === hotelId);
    if (!hotel) {
      throw new Error(`Không tìm thấy khách sạn "${hotelId}"`);
    }

    const roomIndex = hotel.roomTypes.findIndex((r) => r.id === roomTypeId);
    if (roomIndex === -1) {
      throw new Error(`Không tìm thấy hạng phòng "${roomTypeId}"`);
    }

    hotel.roomTypes.splice(roomIndex, 1);
    hotel.totalRoomTypes = hotel.roomTypes.length;
    return { success: true };
  },

  async toggleRoomTypeStatus(hotelId: Id, roomTypeId: Id): Promise<{ id: Id; isActive: boolean }> {
    await delay(150);
    const hotel = db.find((h) => h.id === hotelId);
    if (!hotel) {
      throw new Error(`Không tìm thấy khách sạn "${hotelId}"`);
    }

    const room = hotel.roomTypes.find((r) => r.id === roomTypeId);
    if (!room) {
      throw new Error(`Không tìm thấy hạng phòng "${roomTypeId}"`);
    }

    room.isActive = !room.isActive;
    room.updatedAt = new Date().toISOString();
    return { id: roomTypeId, isActive: room.isActive };
  },
};
