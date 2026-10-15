import { useQuery } from '@tanstack/react-query';
import { useServiceMutation } from '@/lib/query';
import type { Id } from '@/types/common';
import { priceSheetService, type SaveCellsMeta } from '../services/price-sheet.service';
import type { CreatePriceSheetInput, PriceCellPatch, PriceSheetFilter } from '../services/price-sheet.types';

export const priceSheetKeys = {
  all: ['price-sheets'] as const,
  list: (filter: PriceSheetFilter) => [...priceSheetKeys.all, 'list', filter] as const,
  detail: (id: Id) => [...priceSheetKeys.all, 'detail', id] as const,
  copySources: (id: Id) => [...priceSheetKeys.all, 'copy-sources', id] as const,
  sourceCells: (id: Id) => [...priceSheetKeys.all, 'source-cells', id] as const,
};

export const usePriceSheets = (filter: PriceSheetFilter = {}) =>
  useQuery({ queryKey: priceSheetKeys.list(filter), queryFn: () => priceSheetService.list(filter) });

export const usePriceSheet = (id: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.detail(id ?? ''),
    queryFn: () => priceSheetService.get(id ?? ''),
    enabled: !!id,
  });

export const useCopySources = (sheetId: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.copySources(sheetId ?? ''),
    queryFn: () => priceSheetService.listCopySources(sheetId ?? ''),
    enabled: !!sheetId,
  });

export const useSourceCells = (sheetId: Id | undefined) =>
  useQuery({
    queryKey: priceSheetKeys.sourceCells(sheetId ?? ''),
    queryFn: () => priceSheetService.getSourceCells(sheetId ?? ''),
    enabled: !!sheetId,
  });

const invalidate = [priceSheetKeys.all, ['approvals'], ['rates'], ['suppliers'], ['dashboard']];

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

export const useSubmitPriceSheet = () =>
  useServiceMutation(priceSheetService.submit, { invalidate, successMessage: 'Đã gửi duyệt' });

export const useCreateNewVersion = () =>
  useServiceMutation(priceSheetService.createNewVersion, {
    invalidate,
    successMessage: (sheet) => `Đã tạo phiên bản v${sheet.version} (Nháp)`,
  });
