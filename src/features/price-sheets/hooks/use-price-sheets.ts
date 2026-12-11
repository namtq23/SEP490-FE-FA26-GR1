import { useQueries, useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { USE_MOCK } from '@/lib/config';
import { directSheetsApi } from '../services/direct-sheets.api';
import { priceSheetService, type SaveCellsMeta } from '../services/price-sheet.service';
import type {
  CreatePriceSheetInput,
  PriceCellPatch,
  PriceSheetFilter,
  SheetFile,
} from '../services/price-sheet.types';

export const priceSheetKeys = {
  all: ['price-sheets'] as const,
  list: (filter: PriceSheetFilter) => [...priceSheetKeys.all, 'list', filter] as const,
  detail: (id: Id) => [...priceSheetKeys.all, 'detail', id] as const,
  copySources: (id: Id) => [...priceSheetKeys.all, 'copy-sources', id] as const,
  sourceCells: (id: Id) => [...priceSheetKeys.all, 'source-cells', id] as const,
  addendumSheets: (contractId: Id) => [...priceSheetKeys.all, 'addendum-sheets', contractId] as const,
};

export const usePriceSheets = (filter: PriceSheetFilter = {}) =>
  useQuery({ queryKey: priceSheetKeys.list(filter), queryFn: () => priceSheetService.list(filter) });

/** Giá visa/cảnh điểm nhập trực tiếp, hiện trong danh sách Bảng giá như dòng đã duyệt. Chỉ có ở API thật. */
export const useDirectPriceSheets = (enabled = true) =>
  useQuery({
    queryKey: [...priceSheetKeys.all, 'direct'] as const,
    queryFn: directSheetsApi.list,
    enabled: !USE_MOCK && enabled,
  });

export const usePriceSheet = (id: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.detail(id ?? ''),
    queryFn: () => priceSheetService.get(id ?? ''),
    enabled: !!id,
  });

/** Tải song song nhiều bảng giá (tab So sánh) — dùng lại đúng queryKey/queryFn của usePriceSheet. */
export const useSheetDetails = (ids: Id[]) =>
  useQueries({
    queries: ids.map((id) => ({
      queryKey: priceSheetKeys.detail(id),
      queryFn: () => priceSheetService.get(id),
    })),
  });

export const useCopySources = (sheetId: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.copySources(sheetId ?? ''),
    queryFn: () => priceSheetService.listCopySources(sheetId ?? ''),
    enabled: !!sheetId,
  });

/** Các đợt offer (phụ lục) của HĐ nguyên tắc kèm bảng giá — nguồn cho màn so sánh version. */
export const useAddendumSheets = (contractId: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.addendumSheets(contractId ?? ''),
    queryFn: () => priceSheetService.listAddendumSheets(contractId ?? ''),
    enabled: !!contractId,
  });

export const useSourceCells = (sheetId: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.sourceCells(sheetId ?? ''),
    queryFn: () => priceSheetService.getSourceCells(sheetId ?? ''),
    enabled: !!sheetId,
  });

const invalidate = [priceSheetKeys.all, ['approvals'], ['rates'], ['suppliers'], ['dashboard']];
export const useSaveContractFile = () =>
  useServiceMutation(
    ({ sheetId, file }: { sheetId: Id; file: SheetFile | null }) =>
      priceSheetService.saveContractFile(sheetId, file),
    { invalidate, successMessage: 'Đã cập nhật file hợp đồng' },
  );

export const useCreatePriceSheet = () =>
  useServiceMutation((input: CreatePriceSheetInput) => priceSheetService.create(input), {
    invalidate,
    successMessage: 'Đã tạo bảng giá nháp',
  });

/** Lưu ô (tự lưu nháp) — không toast; SaveIndicator hiển thị trạng thái. */
export const useSaveCells = () =>
  useServiceMutation(
    ({ sheetId, patches, meta }: { sheetId: Id; patches: PriceCellPatch[]; meta?: SaveCellsMeta }) =>
      priceSheetService.saveCells(sheetId, patches, meta),
    { invalidate: [priceSheetKeys.all], successMessage: false },
  );

/** Gắn/bỏ file bảng giá NCC gửi về (file đã tải lên Cloudinary trước đó). */
export const useSaveSheetFile = () =>
  useServiceMutation(
    ({ sheetId, file }: { sheetId: Id; file: SheetFile | null }) => priceSheetService.saveFile(sheetId, file),
    {
      invalidate: [priceSheetKeys.all],
      successMessage: (sheet) => (sheet.file ? 'Đã gắn file bảng giá NCC' : 'Đã bỏ file bảng giá'),
    },
  );

export const useSubmitPriceSheet = () =>
  useServiceMutation(priceSheetService.submit, {
    invalidate,
    // Người có quyền gửi thẳng: bảng giá về luôn trạng thái Đã duyệt (price_sheet.submit_direct).
    successMessage: (sheet) =>
      sheet.status === 'approved' ? 'Đã gửi — bảng giá có hiệu lực ngay' : 'Đã gửi duyệt',
  });

export const useCreateNewVersion = () =>
  useServiceMutation(priceSheetService.createNewVersion, {
    invalidate,
    successMessage: (sheet) => `Đã tạo phiên bản v${sheet.version} (Nháp)`,
  });
