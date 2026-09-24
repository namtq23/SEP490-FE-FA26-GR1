import { MOCK_DELAY_MS } from '@/services/config';
import { hotelMockService } from '@/features/accommodation/services/hotel.mock';
import type { HotelSummary } from '@/features/accommodation/services/hotel.types';
import type { StarRatingCategory, StarRatingCode, StarRatingService, UpdateStarRatingInput } from './starRating.types';

const seed: Omit<StarRatingCategory, 'linkedHotelsCount'>[] = [
  { code: '3', star: 3, name: 'Khách sạn 3 sao', description: 'Lưu trú tiêu chuẩn, phù hợp chương trình tối ưu ngân sách.', isActive: true, updatedAt: '2026-09-01' },
  { code: '4', star: 4, name: 'Khách sạn 4 sao', description: 'Lưu trú cao cấp với tiện nghi và dịch vụ đầy đủ.', isActive: true, updatedAt: '2026-09-01' },
  { code: '5-international', star: 5, fiveStarClass: 'international', name: '5 sao quốc tế', description: 'Thương hiệu và tiêu chuẩn dịch vụ quốc tế.', isActive: true, updatedAt: '2026-09-01' },
  { code: '5-local', star: 5, fiveStarClass: 'local', name: '5 sao nội địa', description: 'Khách sạn 5 sao thuộc thương hiệu trong nước.', isActive: true, updatedAt: '2026-09-01' },
  { code: '5-near-threshold', star: 5, fiveStarClass: 'near-threshold', name: '5 sao cận chuẩn', description: 'Khách sạn được theo dõi riêng theo phân loại nghiệp vụ.', isActive: true, updatedAt: '2026-09-01' },
];

const db = seed.map((item) => ({ ...item }));
const delay = () => new Promise((resolve) => setTimeout(resolve, MOCK_DELAY_MS));
const find = (code: StarRatingCode) => {
  const category = db.find((item) => item.code === code);
  if (!category) throw new Error('Không tìm thấy hạng sao.');
  return category;
};

async function linkedHotels(code: StarRatingCode): Promise<HotelSummary[]> {
  const category = find(code);
  const result = await hotelMockService.getHotels({
    star: category.star,
    fiveStarClass: category.fiveStarClass ?? 'all',
    pageSize: 10000,
  });
  return result.items;
}

async function withCount(code: StarRatingCode): Promise<StarRatingCategory> {
  const category = find(code);
  return { ...category, linkedHotelsCount: (await linkedHotels(code)).length };
}

export const starRatingMockService: StarRatingService = {
  async listCategories() {
    await delay();
    return Promise.all(db.map((item) => withCount(item.code)));
  },
  async updateCategory(input: UpdateStarRatingInput) {
    await delay();
    const name = input.name.trim();
    if (!name) throw new Error('Tên hạng sao không được để trống.');
    if (name.length > 80) throw new Error('Tên hạng sao tối đa 80 ký tự.');
    const category = find(input.code);
    category.name = name;
    category.description = input.description.trim();
    category.updatedAt = new Date().toISOString();
    return withCount(input.code);
  },
  async setCategoryStatus(code: StarRatingCode, isActive: boolean) {
    await delay();
    const category = find(code);
    const hotels = await linkedHotels(code);
    if (!isActive && hotels.length > 0) {
      throw new Error(`Không thể tắt hạng sao khi còn ${hotels.length} khách sạn đang liên kết.`);
    }
    category.isActive = isActive;
    category.updatedAt = new Date().toISOString();
    return { ...category, linkedHotelsCount: hotels.length };
  },
  getLinkedHotels: linkedHotels,
};
