import type { ServiceType } from '@/types/common';
import type { PrintLanguage } from '../services/quotation.types';
import type { ChildBand } from './child-pricing';
import { ZH } from './print-labels-zh';

/** Nhãn cố định của bản in — có đủ 3 ngôn ngữ (EXPERIENCE › Print & Export). */
export interface PrintLabels {
  quotation: string;
  tagline: string;
  issued: string;
  validUntil: string;
  to: string;
  tour: string;
  travelDates: string;
  group: string;
  preparedBy: string;
  conditions: string;
  noShopping: string;
  withShopping: string;
  sales: string;
  itinerary: string;
  day: (n: number) => string;
  overnight: string;
  /** "Nghỉ đêm tại Hà Nội" (UC-T04). */
  overnightIn: (place: string) => string;
  /** "Bữa ăn: Sáng · Trưa · Tối" / "Meals: B · L · D" (UC-T03). */
  mealsLine: (meals: readonly ('B' | 'L' | 'D')[]) => string;
  option: (code: string) => string;
  or: string;
  included: string;
  notIncluded: string;
  includedByType: Record<ServiceType, (nights: number) => string>;
  notIncludedItems: string[];
  /** Mục phụ thu phòng đơn trong notIncludedItems — bỏ khi phụ thu đã gồm trong giá (E1-06). */
  notIncludedSingle: string;
  visaFees: string;
  priceTitle: string;
  colOption: string;
  colHotels: string;
  colPrice: string;
  perPax: string;
  nights: (n: number) => string;
  singleSupplement: string;
  /** E1-06: phụ thu phòng đơn đã gồm trong giá (báo giá API) — không ghi "/khách". */
  singleSupplementIncluded: string;
  basedOn: (pax: number, foc: number) => string;
  identicalNights: string;
  groupText: (pax: number, foc: number) => string;
  duration: (days: number, nights: number) => string;
  termsTitle: string;
  terms: (validUntil: string) => string[];
  noValidOption: string;
  weekdays: string[];
  /** Bậc pax: "10–14 khách". */
  paxRange: (range: string) => string;
  /** Chú thích bảng bậc. */
  tierBasis: (focPer: number) => string;
  colSingle: string;
  /** Tiêu đề khối dịch vụ theo ngày. */
  services: string;
  /** Ngày rút gọn cho text chat: "N1", "D1", "第1天". */
  dayShort: (n: number) => string;
  /** Nhãn đầu dòng của điều khoản Sale nhập (#176): "Thanh toán: …". */
  termTypes: Record<'PAYMENT' | 'CANCELLATION' | 'CHILD' | 'GIFT' | 'NOTE', string>;
  /** #175: đuôi danh sách lựa chọn tương đương: "X hoặc Y hoặc tương đương". */
  orEquivalent: string;
  /** Bảng "Phương án khác nhau ở đâu" (#176). */
  diffTitle: string;
  diffIntro: string;
  colDay: string;
  colItem: string;
  diffPrice: string;
  diffVsFirst: (code: string) => string;
  notIncludedInOption: string;
  categoryShort: Record<ServiceType, string>;
  /** Bảng giá trẻ em (chính sách theo giá/khách và giường riêng). */
  childTitle: string;
  childBands: Record<ChildBand, string>;
  colChild: string;
  colChildRate: string;
  childRate: (pct: number) => string;
  childFree: string;
  childAsAdult: string;
  childNote: string;
}

const VI: PrintLabels = {
  quotation: 'BÁO GIÁ',
  tagline: 'Công ty lữ hành inbound · Hà Nội, Việt Nam',
  issued: 'Ngày lập',
  validUntil: 'Hiệu lực đến',
  to: 'Kính gửi',
  tour: 'Tour',
  travelDates: 'Ngày đi',
  group: 'Đoàn',
  preparedBy: 'Người lập',
  conditions: 'Điều kiện',
  noShopping: 'Tour không mua sắm',
  withShopping: 'Có điểm mua sắm',
  sales: 'Sale',
  itinerary: 'Lịch trình',
  day: (n) => `Ngày ${n}`,
  overnight: 'Nghỉ đêm',
  overnightIn: (place) => `Nghỉ đêm tại ${place}`,
  mealsLine: (meals) => `Bữa ăn: ${meals.map((m) => ({ B: 'Sáng', L: 'Trưa', D: 'Tối' })[m]).join(' · ')}`,
  option: (c) => `Phương án ${c}`,
  or: 'hoặc',
  included: 'Bao gồm',
  notIncluded: 'Không bao gồm',
  includedByType: {
    hotel: (n) => `${n} đêm khách sạn, phòng đôi`,
    restaurant: () => 'Các bữa ăn theo chương trình',
    vehicle: () => 'Xe máy lạnh riêng theo chương trình',
    attraction: () => 'Vé tham quan theo chương trình',
    visa: () => 'Công văn nhập cảnh visa đoàn',
  },
  notIncludedItems: [
    'Vé máy bay quốc tế và nội địa',
    'Phụ thu phòng đơn',
    'Đồ uống, tiền tip, chi phí cá nhân',
    'Bảo hiểm du lịch',
  ],
  notIncludedSingle: 'Phụ thu phòng đơn',
  visaFees: 'Phí visa',
  priceTitle: 'Giá tour mỗi khách (USD)',
  colOption: 'Phương án',
  colHotels: 'Khách sạn & dịch vụ',
  colPrice: 'Giá mỗi khách',
  perPax: '/khách',
  nights: (n) => `${n} đêm`,
  singleSupplement: 'Phụ thu phòng đơn',
  singleSupplementIncluded: 'Phụ thu phòng đơn (đã gồm trong giá)',
  basedOn: (pax, foc) => `Áp dụng cho ${pax} khách trả tiền + ${foc} FOC (trưởng đoàn).`,
  identicalNights: 'Các đêm còn lại giống nhau ở mọi phương án.',
  groupText: (pax, foc) => `${pax} khách + ${foc} FOC (trưởng đoàn)`,
  duration: (d, n) => `${d} ngày ${n} đêm`,
  termsTitle: 'Hiệu lực & điều kiện',
  terms: (until) => [
    `Báo giá có hiệu lực đến ${until}, tuỳ tình trạng phòng tại thời điểm xác nhận.`,
    'Đặt cọc 30% khi xác nhận, thanh toán phần còn lại 15 ngày trước ngày đến.',
    'Giá có thể thay đổi vào dịp lễ hoặc khi số khách thay đổi.',
  ],
  noValidOption: 'Chưa có phương án khách sạn đủ mọi đêm.',
  weekdays: ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'],
  paxRange: (r) => `${r} khách`,
  tierBasis: (n) =>
    `Giá mỗi khách tính theo số khách trả tiền thấp nhất của từng bậc; tặng 1 FOC cho mỗi ${n} khách trả tiền.`,
  colSingle: 'Phụ thu phòng đơn',
  services: 'Dịch vụ',
  dayShort: (n) => `N${n}`,
  termTypes: {
    PAYMENT: 'Thanh toán',
    CANCELLATION: 'Huỷ tour',
    CHILD: 'Trẻ em',
    GIFT: 'Quà tặng',
    NOTE: 'Ghi chú',
  },
  orEquivalent: 'hoặc tương đương',
  diffTitle: 'Các phương án khác nhau ở đâu',
  diffIntro: 'Bảng chỉ liệt kê dịch vụ khác nhau; các dịch vụ còn lại giống nhau ở mọi phương án.',
  colDay: 'Ngày',
  colItem: 'Hạng mục',
  diffPrice: 'Giá mỗi khách (USD)',
  diffVsFirst: (c) => `So với phương án ${c}`,
  notIncludedInOption: 'Không có',
  categoryShort: {
    hotel: 'Khách sạn',
    vehicle: 'Xe',
    restaurant: 'Bữa ăn',
    attraction: 'Tham quan',
    visa: 'Visa',
  },
  childTitle: 'Giá trẻ em',
  childBands: {
    UNDER_3: 'Dưới 3 tuổi',
    AGE_3_6: 'Từ 3 đến dưới 6 tuổi, ngủ chung giường với bố mẹ',
    AGE_6_12: 'Từ 6 đến dưới 12 tuổi, ngủ chung giường với bố mẹ',
    OWN_BED: 'Trẻ em ngủ giường riêng',
  },
  colChild: 'Độ tuổi',
  colChildRate: 'Mức giá',
  childRate: (p) => `${p}% giá đoàn`,
  childFree: 'Miễn phí',
  childAsAdult: 'Như người lớn',
  childNote:
    'Giá trẻ em tính theo giá mỗi khách của phương án. Số khách báo giá chưa gồm trẻ ngủ chung giường; trẻ ngủ giường riêng tính như một khách.',
};

const EN: PrintLabels = {
  quotation: 'QUOTATION',
  tagline: 'Inbound tour operator · Hanoi, Vietnam',
  issued: 'Issued',
  validUntil: 'Valid until',
  to: 'To',
  tour: 'Tour',
  travelDates: 'Travel dates',
  group: 'Group',
  preparedBy: 'Prepared by',
  conditions: 'Conditions',
  noShopping: 'No-shopping tour',
  withShopping: 'Includes shopping stops',
  sales: 'Sales',
  itinerary: 'Itinerary',
  day: (n) => `Day ${n}`,
  overnight: 'Overnight',
  overnightIn: (place) => `Overnight in ${place}`,
  mealsLine: (meals) => `Meals: ${meals.join(' · ')}`,
  option: (c) => `Option ${c}`,
  or: 'or',
  included: 'Included',
  notIncluded: 'Not included',
  includedByType: {
    hotel: (n) => `${n} nights twin-sharing hotels`,
    restaurant: () => 'Meals as per itinerary',
    vehicle: () => 'Private air-conditioned coach',
    attraction: () => 'Entrance fees as per itinerary',
    visa: () => 'Group e-visa approval letter',
  },
  notIncludedItems: [
    'International & domestic flights',
    'Single room supplement',
    'Drinks, tips, personal expenses',
    'Travel insurance',
  ],
  notIncludedSingle: 'Single room supplement',
  visaFees: 'Visa fees',
  priceTitle: 'Tour price per person (USD)',
  colOption: 'Option',
  colHotels: 'Hotels & services',
  colPrice: 'Price per pax',
  perPax: '/pax',
  nights: (n) => `${n} night${n > 1 ? 's' : ''}`,
  singleSupplement: 'Single supplement',
  singleSupplementIncluded: 'Single supplement (included in price)',
  basedOn: (pax, foc) => `Based on ${pax} paying guests + ${foc} FOC (tour leader).`,
  identicalNights: 'Other nights identical in all options.',
  groupText: (pax, foc) => `${pax} pax + ${foc} FOC (tour leader)`,
  duration: (d, n) => `${d} days ${n} nights`,
  termsTitle: 'Validity & terms',
  terms: (until) => [
    `Valid until ${until}, subject to hotel availability at the time of confirmation.`,
    '30% deposit on confirmation, balance 15 days before arrival.',
    'Rates may change for national holidays or if the group size changes.',
  ],
  noValidOption: 'No hotel option covers every night yet.',
  weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
  paxRange: (r) => `${r} pax`,
  tierBasis: (n) =>
    `Price per person based on the lowest number of paying guests in each group size; 1 FOC per ${n} paying guests.`,
  colSingle: 'Single supplement',
  services: 'Services',
  dayShort: (n) => `D${n}`,
  termTypes: {
    PAYMENT: 'Payment',
    CANCELLATION: 'Cancellation',
    CHILD: 'Children',
    GIFT: 'Complimentary',
    NOTE: 'Note',
  },
  orEquivalent: 'or similar',
  diffTitle: 'What differs between options',
  diffIntro: 'Only services that differ are listed; everything else is the same in every option.',
  colDay: 'Day',
  colItem: 'Item',
  diffPrice: 'Price per person (USD)',
  diffVsFirst: (c) => `vs. option ${c}`,
  notIncludedInOption: 'Not included',
  categoryShort: {
    hotel: 'Hotel',
    vehicle: 'Transport',
    restaurant: 'Meal',
    attraction: 'Sightseeing',
    visa: 'Visa',
  },
  childTitle: 'Child rates',
  childBands: {
    UNDER_3: 'Under 3 years',
    AGE_3_6: '3 to under 6 years, sharing bed with parents',
    AGE_6_12: '6 to under 12 years, sharing bed with parents',
    OWN_BED: 'Child with own bed',
  },
  colChild: 'Age',
  colChildRate: 'Rate',
  childRate: (p) => `${p}% of group rate`,
  childFree: 'Free',
  childAsAdult: 'Same as adult',
  childNote:
    'Child rates are based on the price per person of each option. The guest count excludes children sharing a bed; a child with own bed counts as one guest.',
};

export const PRINT_LABELS: Record<PrintLanguage, PrintLabels> = { vi: VI, en: EN, zh: ZH };

export const PRINT_LANGUAGES: { value: PrintLanguage; label: string }[] = [
  { value: 'vi', label: 'VI' },
  { value: 'en', label: 'EN' },
  { value: 'zh', label: '中文' },
];

export function isPrintLanguage(value: string | null | undefined): value is PrintLanguage {
  return value === 'vi' || value === 'en' || value === 'zh';
}
