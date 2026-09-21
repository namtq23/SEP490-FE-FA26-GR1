import type { Hotel, Season, MarketSegment, PriceSheet } from '../services/price.types';

export const mockHotels: Hotel[] = [
  {
    id: 'h-01',
    name: 'Sunrise Beach Resort & Spa',
    partnerName: 'Sun Hospitality Group',
    star: 5,
    fiveStarClass: 'international',
    area: 'Đà Nẵng',
    address: 'Võ Nguyên Giáp, Ngũ Hành Sơn, Đà Nẵng',
    contractContact: 'Nguyễn Thuỳ Linh (Sales Director)',
    phone: '0236 398 1234',
    roomTypes: [
      { id: 'r-01', name: 'Deluxe Ocean View', capacity: 2, bedType: '1 King / 2 Twins', baseAreaM2: 42 },
      { id: 'r-02', name: 'Suite Ocean Front', capacity: 2, bedType: '1 King Bed', baseAreaM2: 68 },
      { id: 'r-03', name: 'Family Pool Villa (2PN)', capacity: 4, bedType: '2 King Beds', baseAreaM2: 120 },
    ],
  },
  {
    id: 'h-02',
    name: 'Silk Path Grand Resort & Spa',
    partnerName: 'Silk Path Hotels & Resorts',
    star: 5,
    fiveStarClass: 'local',
    area: 'Sa Pa',
    address: 'Đồi Quan Sứ, Sa Pa, Lào Cai',
    contractContact: 'Hoàng Minh Quân (Revenue Manager)',
    phone: '0214 378 8555',
    roomTypes: [
      { id: 'r-04', name: 'Classic Garden View', capacity: 2, bedType: '1 King / 2 Twins', baseAreaM2: 38 },
      { id: 'r-05', name: 'Premium Mountain View', capacity: 2, bedType: '1 King Bed', baseAreaM2: 45 },
      { id: 'r-06', name: 'Executive Suite', capacity: 3, bedType: '1 King + 1 Sofa', baseAreaM2: 72 },
    ],
  },
  {
    id: 'h-03',
    name: 'Novotel Danang Premier Han River',
    partnerName: 'Accor Hotels Group',
    star: 5,
    fiveStarClass: 'international',
    area: 'Đà Nẵng',
    address: '36 Bạch Đằng, Hải Châu, Đà Nẵng',
    contractContact: 'Lê Thanh Bình (Contract Specialist)',
    phone: '0236 392 9999',
    roomTypes: [
      { id: 'r-07', name: 'Superior Han River', capacity: 2, bedType: '1 King / 2 Twins', baseAreaM2: 35 },
      { id: 'r-08', name: 'Executive Floor Room', capacity: 2, bedType: '1 King Bed', baseAreaM2: 40 },
      { id: 'r-09', name: 'Studio Suite Apartment', capacity: 3, bedType: '1 King + Kitchen', baseAreaM2: 65 },
    ],
  },
  {
    id: 'h-04',
    name: 'City Center Boutique Hotel',
    partnerName: 'Hanoi Elegance Hospitality',
    star: 4,
    area: 'Hà Nội',
    address: '28 Phố Cổ, Hoàn Kiếm, Hà Nội',
    contractContact: 'Vũ Quốc Anh (Sales Manager)',
    phone: '024 3828 6666',
    roomTypes: [
      { id: 'r-10', name: 'Superior City View', capacity: 2, bedType: '1 Queen / 2 Twins', baseAreaM2: 28 },
      { id: 'r-11', name: 'Deluxe Balcony', capacity: 2, bedType: '1 King Bed', baseAreaM2: 35 },
    ],
  },
];

export const mockSeasons: Season[] = [
  {
    id: 's-01',
    name: 'Mùa Hè Cao Điểm 2026',
    type: 'peak',
    fromDate: '01/05/2026',
    toDate: '31/08/2026',
    year: 2026,
  },
  {
    id: 's-02',
    name: 'Mùa Thu - Đông 2026',
    type: 'off-peak',
    fromDate: '01/09/2026',
    toDate: '20/12/2026',
    year: 2026,
  },
  {
    id: 's-03',
    name: 'Mùa Lễ Hội & Tết 2027',
    type: 'peak',
    fromDate: '21/12/2026',
    toDate: '15/02/2027',
    year: 2027,
  },
  {
    id: 's-prev',
    name: 'Mùa Hè 2025 (Mùa trước)',
    type: 'peak',
    fromDate: '01/05/2025',
    toDate: '31/08/2025',
    year: 2025,
  },
];

export const mockSegments: MarketSegment[] = [
  {
    id: 'seg-dom',
    name: 'Nội địa & Đông Nam Á',
    code: 'DOM / SEA',
    description: 'Thị trường khách Việt Nam, Thái Lan, Singapore, Malaysia, Indonesia',
    badgeColor: 'primary',
  },
  {
    id: 'seg-wst',
    name: 'Âu - Mỹ - Úc',
    code: 'WESTERN',
    description: 'Thị trường khách Âu, Mỹ, Canada, Úc (Tiêu chuẩn dịch vụ cao cấp)',
    badgeColor: 'info',
  },
  {
    id: 'seg-nea',
    name: 'Đông Bắc Á',
    code: 'NEA (Hàn / Nhật / Đài)',
    description: 'Khách Hàn Quốc, Nhật Bản, Đài Loan, Trung Quốc',
    badgeColor: 'accent',
  },
  {
    id: 'seg-ind',
    name: 'Ấn Độ & Trung Đông',
    code: 'INDIA / ME',
    description: 'Khách Ấn Độ, UAE, Ả Rập (Yêu cầu riêng về ẩm thực Halal/Chay)',
    badgeColor: 'warning',
  },
];

export const mockPriceSheets: PriceSheet[] = [
  {
    id: 'ps-sunrise-s01',
    hotelId: 'h-01',
    seasonId: 's-01',
    year: 2026,
    status: 'returned',
    returnedReason:
      'Chênh lệch giá phòng Deluxe giữa khách Âu-Mỹ (seg-wst) và khách Á (seg-nea) chưa đúng quy tắc khung sàn hợp đồng. Thiếu phụ thu giường phụ giai đoạn cuối tuần tháng 7 (trang 4 file hợp đồng đính kèm). Vui lòng kiểm tra lại giá offer và điền phụ thu.',
    returnedBy: 'Trần Thị Bích (Manager Lưu trú)',
    returnedAt: '21/09/2026 09:15',
    sourcePdfUrl: '/mock-contracts/Contract_SunriseBeach_Summer2026.pdf',
    sourcePdfName: 'Contract_SunriseBeach_Summer2026.pdf',
    sourcePdfSize: '4.2 MB',
    updatedAt: '21/09/2026 09:15',
    cells: [
      // r-01: Deluxe Ocean View
      { roomTypeId: 'r-01', segmentId: 'seg-dom', commonPrice: 2200000, offerPrice: 1950000, surcharge: 250000, note: 'Bao gồm ăn sáng 2 khách' },
      { roomTypeId: 'r-01', segmentId: 'seg-wst', commonPrice: 2500000, offerPrice: 2150000, surcharge: 300000, note: 'Khách Âu yêu cầu tầng cao' },
      { roomTypeId: 'r-01', segmentId: 'seg-nea', commonPrice: 2350000, offerPrice: 2050000, surcharge: 250000, note: 'Chưa có phụ thu cuối tuần T7' },
      { roomTypeId: 'r-01', segmentId: 'seg-ind', commonPrice: 2400000, offerPrice: 2100000, surcharge: 280000, note: 'Set menu sáng chay' },

      // r-02: Suite Ocean Front
      { roomTypeId: 'r-02', segmentId: 'seg-dom', commonPrice: 3800000, offerPrice: 3400000, surcharge: 400000, note: 'Welcome fruit & wine' },
      { roomTypeId: 'r-02', segmentId: 'seg-wst', commonPrice: 4200000, offerPrice: 3750000, surcharge: 500000 },
      { roomTypeId: 'r-02', segmentId: 'seg-nea', commonPrice: 4000000, offerPrice: 3600000, surcharge: 450000 },
      { roomTypeId: 'r-02', segmentId: 'seg-ind', commonPrice: 4100000, offerPrice: 3650000, surcharge: 450000 },

      // r-03: Family Pool Villa (2PN)
      { roomTypeId: 'r-03', segmentId: 'seg-dom', commonPrice: 7500000, offerPrice: 6800000, surcharge: 800000, note: 'Tiêu chuẩn 4 người lớn' },
      { roomTypeId: 'r-03', segmentId: 'seg-wst', commonPrice: 8500000, offerPrice: 7600000, surcharge: 1000000 },
      { roomTypeId: 'r-03', segmentId: 'seg-nea', commonPrice: 8000000, offerPrice: 7200000, surcharge: 900000 },
      { roomTypeId: 'r-03', segmentId: 'seg-ind', commonPrice: 8200000, offerPrice: 7400000, surcharge: 900000 },
    ],
  },

  {
    id: 'ps-silkpath-s02',
    hotelId: 'h-02',
    seasonId: 's-02',
    year: 2026,
    status: 'draft',
    sourcePdfUrl: '/mock-contracts/RateSheet_SilkPath_FW2026.pdf',
    sourcePdfName: 'RateSheet_SilkPath_FW2026.pdf',
    sourcePdfSize: '2.8 MB',
    updatedAt: '20/09/2026 16:30',
    cells: [
      { roomTypeId: 'r-04', segmentId: 'seg-dom', commonPrice: 1800000, offerPrice: 1600000, surcharge: 200000 },
      { roomTypeId: 'r-04', segmentId: 'seg-wst', commonPrice: 2100000, offerPrice: 1850000, surcharge: 250000 },
      { roomTypeId: 'r-04', segmentId: 'seg-nea', commonPrice: 1950000, offerPrice: 1750000 },
      { roomTypeId: 'r-04', segmentId: 'seg-ind', commonPrice: 2000000, offerPrice: 1800000 },

      { roomTypeId: 'r-05', segmentId: 'seg-dom', commonPrice: 2400000, offerPrice: 2150000 },
      { roomTypeId: 'r-05', segmentId: 'seg-wst', commonPrice: 2800000, offerPrice: 2500000 },
      { roomTypeId: 'r-05', segmentId: 'seg-nea', commonPrice: 2600000, offerPrice: 2300000 },
      { roomTypeId: 'r-05', segmentId: 'seg-ind', commonPrice: 2650000, offerPrice: 2350000 },

      { roomTypeId: 'r-06', segmentId: 'seg-dom', commonPrice: 4200000, offerPrice: 3800000 },
      { roomTypeId: 'r-06', segmentId: 'seg-wst', commonPrice: 4800000, offerPrice: 4300000 },
      { roomTypeId: 'r-06', segmentId: 'seg-nea', commonPrice: 4500000, offerPrice: 4000000 },
      { roomTypeId: 'r-06', segmentId: 'seg-ind', commonPrice: 4600000, offerPrice: 4100000 },
    ],
  },

  {
    id: 'ps-novotel-s01',
    hotelId: 'h-03',
    seasonId: 's-01',
    year: 2026,
    status: 'pending',
    submittedAt: '21/09/2026 08:00',
    sourcePdfUrl: '/mock-contracts/Novotel_DaNang_Official_Rate.pdf',
    sourcePdfName: 'Novotel_DaNang_Official_Rate.pdf',
    sourcePdfSize: '5.1 MB',
    updatedAt: '21/09/2026 08:00',
    notes: 'Đã hoàn thành phụ thu buffet và chiết khấu cho khách lưu trú trên 3 đêm.',
    cells: [
      { roomTypeId: 'r-07', segmentId: 'seg-dom', commonPrice: 2100000, offerPrice: 1850000 },
      { roomTypeId: 'r-07', segmentId: 'seg-wst', commonPrice: 2450000, offerPrice: 2150000 },
      { roomTypeId: 'r-07', segmentId: 'seg-nea', commonPrice: 2300000, offerPrice: 2000000 },
      { roomTypeId: 'r-07', segmentId: 'seg-ind', commonPrice: 2350000, offerPrice: 2050000 },

      { roomTypeId: 'r-08', segmentId: 'seg-dom', commonPrice: 3200000, offerPrice: 2850000 },
      { roomTypeId: 'r-08', segmentId: 'seg-wst', commonPrice: 3600000, offerPrice: 3200000 },
      { roomTypeId: 'r-08', segmentId: 'seg-nea', commonPrice: 3400000, offerPrice: 3000000 },
      { roomTypeId: 'r-08', segmentId: 'seg-ind', commonPrice: 3500000, offerPrice: 3100000 },

      { roomTypeId: 'r-09', segmentId: 'seg-dom', commonPrice: 4500000, offerPrice: 4000000 },
      { roomTypeId: 'r-09', segmentId: 'seg-wst', commonPrice: 5100000, offerPrice: 4500000 },
      { roomTypeId: 'r-09', segmentId: 'seg-nea', commonPrice: 4800000, offerPrice: 4250000 },
      { roomTypeId: 'r-09', segmentId: 'seg-ind', commonPrice: 4900000, offerPrice: 4350000 },
    ],
  },
];
