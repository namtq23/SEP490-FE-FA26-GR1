import { addDays } from '@/lib/dates';
import type { MarketSegment, Season } from '@/features/settings/services/catalog.types';
import type { PriceContract } from '@/features/suppliers/services/contract.types';
import { netPrice } from '@/features/price-sheets/utils/cell-price';
import { seasonOn } from '@/features/settings/utils/season-utils';
import type { OptionCode, PriceSource, Quotation } from '@/features/quotes/services/quotation.types';
import { migrateQuotation, type LegacyQuotation } from '@/features/quotes/utils/option-migration';
import type { GeneratedSheets } from './sheet-generator';
import type { SupplierSeed } from './seed-types';

/** Một dòng báo giá mẫu, lấy giá từ ô Kho giá đã sinh (snapshot tại ngày tạo báo giá). */
export interface LineSpec {
  day: number;
  /** Mã ngắn NCC, vd 'ichn' → 'sup-ichn'. */
  sup: string;
  /** Mã mục dịch vụ. */
  svc: string;
  qty?: number;
  rooms?: number;
  nights?: number;
  opt?: OptionCode;
  sell?: number;
  extraKm?: number;
  /** Không có bảng giá trong kho → snapshot tay (vd Furama Thu–Đông 2026 ở BG-2026-0142). */
  manual?: {
    net: number;
    ss?: number;
    validFrom?: string;
    validTo?: string;
    contractId?: string;
    seasonId?: string;
  };
  /** Dòng nhập tay nguồn rủi ro (cần `manual.net`). */
  risky?: Exclude<PriceSource, 'repository'>;
}

export type QuoteSpec = Omit<
  Quotation,
  'items' | 'ruleDecisions' | 'options' | 'selectedOption' | 'revision'
> & {
  lines: LineSpec[];
  options?: OptionCode[];
  selected?: OptionCode;
};

export interface QuoteBuildContext {
  suppliers: SupplierSeed[];
  generated: GeneratedSheets;
  contracts: PriceContract[];
  seasons: Season[];
  segments: MarketSegment[];
}

export function buildQuote(spec: QuoteSpec, ctx: QuoteBuildContext): Quotation {
  const persons = spec.pax + spec.groupFoc;
  const items = spec.lines.map((line, index): LegacyQuotation['items'][number] => {
    const seed = ctx.suppliers.find((s) => s.supplier.id === `sup-${line.sup}`);
    const item = seed?.items.find((i) => i.code === line.svc);
    if (!seed || !item) throw new Error(`Seed báo giá ${spec.code}: không thấy ${line.sup}/${line.svc}`);
    const useDate = addDays(spec.departureDate, line.day - 1);
    const season = seasonOn(ctx.seasons, useDate);
    const sheet = ctx.generated.sheets
      .filter((s) => s.supplierId === seed.supplier.id && s.seasonId === season?.id)
      .filter((s) => s.status === 'approved' || s.status === 'expired')
      .sort((a, b) => b.version - a.version)[0];
    const cell =
      sheet && !line.risky
        ? ctx.generated.cells.find(
            (c) => c.sheetId === sheet.id && c.serviceItemId === item.id && c.segmentId === spec.segmentId,
          )
        : undefined;
    if (!cell && !line.manual)
      throw new Error(`Seed báo giá ${spec.code}: chưa có giá ${line.sup}/${line.svc} ngày ${useDate}`);

    const contract = line.risky
      ? undefined
      : ctx.contracts.find((c) => c.id === (line.manual?.contractId ?? sheet?.contractId));
    const isHotel = item.type === 'hotel';
    const rooms = line.rooms ?? Math.ceil(persons / 2);
    const nights = line.nights ?? 1;
    const quantity = line.qty ?? (isHotel ? rooms * nights : item.type === 'vehicle' ? 1 : persons);

    return {
      id: `qi-${spec.id.replace('q-', '')}-${index + 1}`,
      dayNo: line.day,
      sortOrder: index + 1,
      serviceType: item.type,
      source: line.risky ?? 'repository',
      sourceCellId: cell?.id,
      sheetId: cell ? sheet?.id : undefined,
      supplierId: seed.supplier.id,
      serviceItemId: item.id,
      supplierName: seed.supplier.name,
      serviceName: item.name,
      serviceNameEn: item.nameEn,
      serviceNameZh: item.nameZh,
      starTierId: seed.supplier.hotel?.starTierId,
      regionId: seed.supplier.regionId,
      vehicleRegionId: item.type === 'vehicle' ? seed.supplier.vehicleRegionId : undefined,
      snapshot: {
        currency: seed.currency,
        net: cell ? (netPrice(cell) ?? 0) : (line.manual?.net ?? 0),
        singleSupplement: cell ? cell.singleSupplement : (line.manual?.ss ?? null),
        focPolicy: cell ? cell.focPolicy : (item.pricing.foc ?? null),
        extraKmPrice: cell ? cell.extraKmPrice : (item.pricing.km ?? null),
        validFrom: cell ? sheet?.effectiveFrom : line.manual?.validFrom,
        validTo: cell ? sheet?.effectiveTo : line.manual?.validTo,
        contractCode: contract?.code,
        contractValidTo: contract?.validTo,
        segmentId: line.risky ? undefined : spec.segmentId,
        seasonId: line.risky ? undefined : (line.manual?.seasonId ?? sheet?.seasonId),
        sheetVersion: cell ? sheet?.version : undefined,
        capturedAt: spec.createdAt,
      },
      quantity,
      rooms: isHotel ? rooms : undefined,
      nights: isHotel ? nights : undefined,
      extraKm: line.extraKm,
      focQty: null,
      quotedUnitUsd: line.sell ?? null,
      hotelOption: isHotel ? (line.opt ?? 'A') : undefined,
    };
  });

  const { lines: _lines, options, selected, ...rest } = spec;
  void _lines;
  // Seed viết theo dạng phương án KS cũ (opt A/B) rồi chuyển sang phương án tour như dữ liệu v1.
  return migrateQuotation({
    ...rest,
    revision: 0,
    hotelOptions: (options ?? ['A', 'B']).map((code) => ({ code })),
    selectedOption: selected ?? 'A',
    items,
    ruleDecisions: [],
  });
}
