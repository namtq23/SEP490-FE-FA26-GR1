import { MOCK_DELAY_MS } from '@/services/config';
import type { Id } from '@/types/common';
import type {
  PriceSheetService,
  Hotel,
  Season,
  MarketSegment,
  PriceSheet,
  PriceCell,
} from './price.types';
import {
  mockHotels,
  mockSeasons,
  mockSegments,
  mockPriceSheets,
} from '../mocks/price.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

let priceSheetsDb: PriceSheet[] = [...mockPriceSheets];

export const priceService: PriceSheetService = {
  async getHotels(): Promise<Hotel[]> {
    await delay(100);
    return [...mockHotels];
  },

  async getSeasons(): Promise<Season[]> {
    await delay(100);
    return [...mockSeasons];
  },

  async getSegments(): Promise<MarketSegment[]> {
    await delay(100);
    return [...mockSegments];
  },

  async getPriceSheet(hotelId: Id, seasonId: Id): Promise<PriceSheet> {
    await delay();
    const found = priceSheetsDb.find(
      (ps) => ps.hotelId === hotelId && ps.seasonId === seasonId
    );

    if (found) {
      return { ...found, cells: [...found.cells] };
    }

    // Nếu chưa có bảng giá cho cặp Khách sạn - Mùa này, khởi tạo một bản nháp mới
    const hotel = mockHotels.find((h) => h.id === hotelId) ?? mockHotels[0];
    const season = mockSeasons.find((s) => s.id === seasonId) ?? mockSeasons[0];

    const defaultCells: PriceCell[] = [];
    hotel.roomTypes.forEach((room) => {
      mockSegments.forEach((segment) => {
        defaultCells.push({
          roomTypeId: room.id,
          segmentId: segment.id,
          commonPrice: 2000000,
          offerPrice: 1800000,
          surcharge: 0,
        });
      });
    });

    const newSheet: PriceSheet = {
      id: `ps-${hotelId}-${seasonId}`,
      hotelId,
      seasonId,
      year: season.year,
      status: 'draft',
      cells: defaultCells,
      updatedAt: 'Vừa khởi tạo',
    };

    priceSheetsDb.push(newSheet);
    return { ...newSheet };
  },

  async saveDraft(sheet: PriceSheet): Promise<PriceSheet> {
    await delay(300);
    const updated: PriceSheet = {
      ...sheet,
      status: sheet.status === 'returned' ? 'returned' : 'draft',
      updatedAt: 'Vừa lưu nháp',
    };
    priceSheetsDb = priceSheetsDb.map((item) =>
      item.id === sheet.id ? updated : item
    );
    if (!priceSheetsDb.some((item) => item.id === sheet.id)) {
      priceSheetsDb.push(updated);
    }
    return updated;
  },

  async submitForApproval(id: Id, note?: string): Promise<PriceSheet> {
    await delay(400);
    const sheet = priceSheetsDb.find((item) => item.id === id);
    if (!sheet) throw new Error('Không tìm thấy bảng giá để gửi duyệt');

    const updated: PriceSheet = {
      ...sheet,
      status: 'pending',
      submittedAt: 'Vừa xong',
      updatedAt: 'Vừa gửi duyệt',
      notes: note ?? sheet.notes,
      // Khi đã gửi duyệt, đánh dấu lý do cũ đã được xử lý
      returnedReason: undefined,
    };

    priceSheetsDb = priceSheetsDb.map((item) =>
      item.id === id ? updated : item
    );
    return updated;
  },

  async copyFromSeason(
    targetHotelId: Id,
    targetSeasonId: Id,
    sourceSeasonId: Id,
    adjustPercent: number
  ): Promise<PriceSheet> {
    await delay(350);
    const targetSheet = await this.getPriceSheet(targetHotelId, targetSeasonId);
    const sourceSheet = priceSheetsDb.find(
      (ps) => ps.hotelId === targetHotelId && ps.seasonId === sourceSeasonId
    ) ?? targetSheet;

    const multiplier = 1 + adjustPercent / 100;

    const newCells: PriceCell[] = targetSheet.cells.map((cell) => {
      const sourceCell = sourceSheet.cells.find(
        (sc) => sc.roomTypeId === cell.roomTypeId && sc.segmentId === cell.segmentId
      );
      if (!sourceCell) return cell;

      return {
        ...cell,
        commonPrice: Math.round((sourceCell.commonPrice * multiplier) / 10000) * 10000,
        offerPrice: sourceCell.offerPrice
          ? Math.round((sourceCell.offerPrice * multiplier) / 10000) * 10000
          : undefined,
        surcharge: sourceCell.surcharge,
        note: `Sao chép từ mùa trước (${adjustPercent >= 0 ? '+' : ''}${adjustPercent}%)`,
      };
    });

    const updated: PriceSheet = {
      ...targetSheet,
      cells: newCells,
      updatedAt: `Sao chép từ mùa trước (${adjustPercent >= 0 ? '+' : ''}${adjustPercent}%)`,
    };

    priceSheetsDb = priceSheetsDb.map((item) =>
      item.id === targetSheet.id ? updated : item
    );
    return updated;
  },

  async attachPdf(id: Id, fileName: string, fileSize = '3.5 MB'): Promise<PriceSheet> {
    await delay(250);
    const sheet = priceSheetsDb.find((item) => item.id === id);
    if (!sheet) throw new Error('Không tìm thấy bảng giá');

    const updated: PriceSheet = {
      ...sheet,
      sourcePdfName: fileName,
      sourcePdfSize: fileSize,
      sourcePdfUrl: `/mock-contracts/${fileName}`,
      updatedAt: 'Vừa đính kèm hợp đồng PDF',
    };

    priceSheetsDb = priceSheetsDb.map((item) =>
      item.id === id ? updated : item
    );
    return updated;
  },
};
