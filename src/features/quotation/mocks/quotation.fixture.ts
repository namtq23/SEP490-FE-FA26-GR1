import type { Quotation } from '../services/quotation.types';

export const quotationFixtures: Quotation[] = [
  {
    id: 'q-001', code: 'BG-2026-001', status: 'draft', updatedAt: '2026-09-18T09:30:00',
    partnerName: 'Formosa Travel', tourName: 'Hà Nội – Hạ Long 5N4Đ', market: 'Đài Loan',
    itinerary: 'Hà Nội → Ninh Bình → Hạ Long → Hà Nội', departureDate: '2027-01-12', returnDate: '2027-01-16',
    pax: 24, exchangeRateVnd: 26000, otherCostVndPerPax: 3850000, sellingUsdPerPax: 260,
    selectedHotelId: 'ho-001', note: 'Giá cho đoàn dự kiến. Kiểm tra lại giá khách sạn đầu năm 2027.',
    hotelOptions: [
      { id: 'ho-001', hotelName: 'Hạ Long Bay View', area: 'Hạ Long', star: 4, roomType: 'ROH', rooms: 12, nights: 2, netVndPerRoomNight: 930000, source: 'estimated', note: 'Ước tính giá 2026 + 7%' },
      { id: 'ho-002', hotelName: 'Grand Hạ Long', area: 'Hạ Long', star: 4, roomType: 'Deluxe', rooms: 12, nights: 2, netVndPerRoomNight: 990000, source: 'requested', note: 'Đã gửi yêu cầu báo giá' },
      { id: 'ho-003', hotelName: 'Marina Pearl Hotel', area: 'Hạ Long', star: 4, roomType: 'Superior', rooms: 12, nights: 2, netVndPerRoomNight: 965000, source: 'contract', validUntil: '2026-12-31' },
    ],
  },
  {
    id: 'q-002', code: 'BG-2026-002', status: 'sent', updatedAt: '2026-09-17T15:00:00', sentAt: '2026-09-17T15:00:00',
    partnerName: 'Asia Pacific Tours', tourName: 'Đà Nẵng – Hội An 5N4Đ', market: 'Singapore',
    itinerary: 'Đà Nẵng → Hội An → Bà Nà → Đà Nẵng', departureDate: '2026-12-03', returnDate: '2026-12-07',
    pax: 18, exchangeRateVnd: 25900, otherCostVndPerPax: 4020000, sellingUsdPerPax: 270,
    selectedHotelId: 'ho-004', note: 'Đã gửi phương án khách sạn đồng cấp cho đối tác.',
    hotelOptions: [
      { id: 'ho-004', hotelName: 'Seaside Hội An', area: 'Hội An', star: 4, roomType: 'ROH', rooms: 9, nights: 3, netVndPerRoomNight: 940000, source: 'offer', validUntil: '2026-12-31' },
      { id: 'ho-005', hotelName: 'Riverside Garden', area: 'Hội An', star: 4, roomType: 'Deluxe', rooms: 9, nights: 3, netVndPerRoomNight: 985000, source: 'contract', validUntil: '2026-12-31' },
    ],
  },
  {
    id: 'q-003', code: 'BG-2026-003', status: 'confirmed', updatedAt: '2026-09-10T11:00:00', sentAt: '2026-09-09T14:00:00', confirmedAt: '2026-09-10T11:00:00',
    partnerName: 'Golden Route', tourName: 'Phú Quốc nghỉ dưỡng 4N3Đ', market: 'Đài Loan',
    itinerary: 'Phú Quốc → Nam đảo → Dương Đông', departureDate: '2026-11-08', returnDate: '2026-11-11',
    pax: 16, exchangeRateVnd: 25800, otherCostVndPerPax: 3520000, sellingUsdPerPax: 250,
    selectedHotelId: 'ho-006', note: 'Đối tác đã xác nhận phương án.',
    hotelOptions: [
      { id: 'ho-006', hotelName: 'Sunset Resort Phú Quốc', area: 'Phú Quốc', star: 5, roomType: 'ROH', rooms: 8, nights: 3, netVndPerRoomNight: 1120000, source: 'offer', validUntil: '2026-11-30' },
      { id: 'ho-007', hotelName: 'Island Pearl Resort', area: 'Phú Quốc', star: 5, roomType: 'Deluxe', rooms: 8, nights: 3, netVndPerRoomNight: 1180000, source: 'contract', validUntil: '2026-12-31' },
    ],
  },
];
