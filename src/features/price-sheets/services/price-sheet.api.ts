import { httpClient } from '@/lib/http-client';
import type { Currency, Id, Paginated } from '@/types/common';
import { catalogApi } from '@/features/settings/services/catalog.api';
import { getContract } from '@/features/suppliers/services/contract.api';
import { supplierApi } from '@/features/suppliers/services/supplier.api';
import {
  peopleMap,
  toAddendumSheet,
  toApprovalHistory,
  toCopySource,
  toCreatePriceSheetBody,
  toPriceCell,
  toPriceCellPatchBody,
  toPriceSheet,
  toPriceSheetQuery,
  toPriceSheetRow,
  toSaveCellsMetaBody,
  type ApiAddendumSheet,
  type ApiApprovalHistory,
  type ApiCopySource,
  type ApiPriceCell,
  type ApiPriceSheet,
  type ApiPriceSheetDetail,
  type ApiPriceSheetListItem,
} from './price-sheet.mapper';
import type { PriceSheetService } from './price-sheet.service';
import { segmentsOfSheet } from '../utils/all-markets';

async function currencyOf(sheetId: Id): Promise<Currency> {
  const detail = await httpClient.get<ApiPriceSheetDetail>(`/price-sheets/${sheetId}`);
  return detail.sheet.currencyCode as Currency;
}

export const priceSheetApi: PriceSheetService = {
  saveContractFile: async (sheetId, file) =>
    toPriceSheet(
      await httpClient.patch<ApiPriceSheet>(`/price-sheets/${sheetId}`, {
        contractDocumentUrl: file?.url ?? '',
      }),
    ),
  list: async (filter) => {
    const res = await httpClient.get<Paginated<ApiPriceSheetListItem>>(
      '/price-sheets',
      toPriceSheetQuery(filter),
    );
    return res.data.map(toPriceSheetRow);
  },

  get: async (id) => {
    const api = await httpClient.get<ApiPriceSheetDetail>(`/price-sheets/${id}`);
    const sheet = toPriceSheet(api.sheet);
    const [profile, contract, seasons, segments] = await Promise.all([
      supplierApi.get(sheet.supplierId),
      getContract(sheet.contractId),
      catalogApi.listSeasons(),
      catalogApi.listSegments(),
    ]);
    const season = seasons.find((s) => s.id === sheet.seasonId);
    if (!season) throw new Error(`Không tìm thấy mùa ${sheet.seasonId}`);
    // Bảng giá của phụ lục offer: đọc thêm phụ lục để đầu Trình nhập chỉ rõ đang nhập cho đợt nào.
    const addendum = sheet.addendumId
      ? (await supplierApi.listAddenda(sheet.contractId)).find((a) => a.id === sheet.addendumId)
      : undefined;
    const cells = api.cells.map((c) => toPriceCell(c, sheet.currency));
    const history = api.history.map(toApprovalHistory);
    const previous = api.previous
      ? {
          sheet: toPriceSheet(api.previous.sheet),
          season: seasons.find((s) => s.id === String(api.previous!.seasonId)) ?? season,
          cells: api.previous.cells.map((c) => toPriceCell(c, sheet.currency)),
        }
      : null;
    return {
      sheet,
      supplier: profile.supplier,
      contract,
      addendum,
      season,
      items: profile.items,
      restaurantAddress: profile.restaurant?.address ?? undefined,
      // Nhà hàng: một cột giả "áp mọi thị trường" thay cho danh mục phân khúc (utils/all-markets.ts).
      segments: segmentsOfSheet(
        sheet.serviceType,
        segments.filter((s) => !s.disabled),
      ),
      cells,
      previous,
      history,
      people: peopleMap(api.people),
    };
  },

  create: async (input) =>
    toPriceSheet(await httpClient.post<ApiPriceSheet>('/price-sheets', toCreatePriceSheetBody(input))),

  saveCells: async (sheetId, patches, meta) => {
    const [cells, currency] = await Promise.all([
      httpClient.put<ApiPriceCell[]>(`/price-sheets/${sheetId}/cells`, {
        patches: patches.map(toPriceCellPatchBody),
        meta: toSaveCellsMetaBody(meta),
      }),
      currencyOf(sheetId),
    ]);
    return cells.map((c) => toPriceCell(c, currency));
  },

  // BE chỉ lưu URL Cloudinary; chuỗi rỗng = bỏ file đã gắn.
  saveFile: async (sheetId, file) =>
    toPriceSheet(
      await httpClient.patch<ApiPriceSheet>(`/price-sheets/${sheetId}`, { documentUrl: file?.url ?? '' }),
    ),

  submit: async (sheetId) =>
    toPriceSheet(await httpClient.post<ApiPriceSheet>(`/price-sheets/${sheetId}/submit`)),

  createNewVersion: async (sheetId) =>
    toPriceSheet(await httpClient.post<ApiPriceSheet>(`/price-sheets/${sheetId}/new-version`)),

  listCopySources: async (sheetId) =>
    (await httpClient.get<ApiCopySource[]>(`/price-sheets/${sheetId}/copy-sources`)).map(toCopySource),

  listAddendumSheets: async (contractId) =>
    (await httpClient.get<ApiAddendumSheet[]>(`/price-sheets/contracts/${contractId}/addendum-sheets`)).map(
      toAddendumSheet,
    ),

  getSourceCells: async (sheetId) => {
    const [cells, currency] = await Promise.all([
      httpClient.get<ApiPriceCell[]>(`/price-sheets/${sheetId}/cells`),
      currencyOf(sheetId),
    ]);
    return cells.map((c) => toPriceCell(c, currency));
  },

  history: async (sheetId) =>
    (await httpClient.get<ApiApprovalHistory[]>(`/price-sheets/${sheetId}/history`)).map(toApprovalHistory),
};
