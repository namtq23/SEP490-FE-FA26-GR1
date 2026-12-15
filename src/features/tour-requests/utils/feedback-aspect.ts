/** Nhãn tiếng Việt cho mã khía cạnh phản hồi (feedback_opinion.aspect). */
export const FEEDBACK_ASPECT_LABEL: Record<string, string> = {
  PACE: 'Nhịp độ',
  ROUTE: 'Lộ trình',
  ATTRACTION: 'Điểm tham quan',
  FOOD_TASTE: 'Khẩu vị',
  FOOD_DIETARY: 'Ăn kiêng',
  FOOD_QUALITY: 'Chất lượng món ăn',
  HOTEL_QUALITY: 'Chất lượng khách sạn',
  HOTEL_LOCATION: 'Vị trí khách sạn',
  TRANSPORT: 'Di chuyển',
  SHOPPING: 'Mua sắm',
  GUIDE: 'Hướng dẫn viên',
  VALUE: 'Giá trị',
  SAFETY: 'An toàn',
  OVERALL: 'Tổng thể',
  OTHER: 'Khác',
};

export const aspectLabel = (aspect: string) => FEEDBACK_ASPECT_LABEL[aspect] ?? aspect;
