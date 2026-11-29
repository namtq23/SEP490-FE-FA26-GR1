import { useQuery } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { AlertTriangle, CheckCircle2, ExternalLink, FileText } from 'lucide-react';
import { addDays, isWithin } from '@/lib/dates';
import { formatDate, formatDateTime, formatNumber } from '@/lib/format';
import { splitPriceSource } from '@/features/price-sheets/utils/attraction-price-source';
import type { BackendQuotationDetail, BackendQuotationItem } from '../../services/quotation-detail.api';
import type { QuotationPriceOption } from '../../services/quotation-price-options.api';
import {
  fetchMenuPackage,
  fetchPriceContract,
  fetchServicePrice,
  type PriceSourceDetail,
  type PriceSourceMenu,
} from '../../services/price-source.api';
import { MEAL_TYPE_LABELS, type MealType } from '@/features/suppliers/services/service-item.types';
import { AskDocumentsButton } from '@/features/ai-qa';
import styles from './PriceSourcePanel.module.css';

/** Chỉ mở liên kết http(s); dữ liệu nguồn do người dùng nhập. */
function safeUrl(url: string | null | undefined) {
  return url && /^https?:\/\//i.test(url) ? url : undefined;
}

function money(value: number, currency: string) {
  return `${formatNumber(value, currency === 'VND' ? 0 : 2)} ${currency}`;
}

/** Gộp dữ liệu từ dòng Kho giá vừa chọn hoặc từ giá đang gắn với dòng báo giá. */
interface SourceView extends Partial<PriceSourceDetail> {
  supplierName?: string | null;
  serviceName?: string | null;
  contractNumber?: string | null;
  contractValidTo?: string | null;
}

/**
 * Panel cạnh form dòng dịch vụ: hiện nguồn của giá vốn (Kho giá → hợp đồng/phụ lục → file scan)
 * để sale đối chiếu ngay khi điền giá, không phải rời báo giá hay mở tab Bảng giá.
 */
export function PriceSourcePanel({
  detail,
  item,
  selected,
  manual,
  cost,
  dayNumber,
}: {
  detail: BackendQuotationDetail;
  item?: BackendQuotationItem;
  selected: QuotationPriceOption | null;
  manual: boolean;
  cost: number;
  dayNumber: number;
}) {
  const linkedId =
    !selected && !manual && item?.priceSource === 'REPOSITORY' ? (item.servicePriceId ?? null) : null;
  // Hỏi tài liệu ngay tại nguồn giá của dòng (spec BE-AQA §9): dòng có giá Kho → phạm vi đúng dòng (NCC, ngày đi,
  // phân khúc); dòng nhập tay chưa gắn NCC → phạm vi cả báo giá.
  const ask = item ? (
    <AskDocumentsButton
      size="xs"
      scope={item.servicePriceId ? { quotationItemId: item.id } : { quotationId: Number(detail.id) }}
      chips={[
        item.servicePriceId
          ? { key: 'quotationItemId', label: `Dòng: ${item.name}` }
          : { key: 'quotationId', label: 'Cả báo giá (dòng nhập tay)' },
      ]}
    />
  ) : null;
  const linked = useQuery({
    queryKey: ['quote-price-source', linkedId],
    queryFn: () => fetchServicePrice(linkedId!),
    enabled: linkedId != null,
    staleTime: 60_000,
  });

  const source: SourceView | null = selected
    ? { ...selected, netPrice: selected.netPrice }
    : linkedId != null && linked.data
      ? {
          ...linked.data,
          supplierName: item?.supplierName,
          serviceName: item?.name,
          contractNumber: item?.contractNumber,
          contractValidTo: item?.contractValidTo,
        }
      : null;

  const contractId = source?.priceContractId ?? null;
  const contract = useQuery({
    queryKey: ['quote-price-contract', contractId],
    queryFn: () => fetchPriceContract(contractId!),
    enabled: contractId != null,
    staleTime: 60_000,
  });

  // Suất ăn: menu của set đang chọn để sale đối chiếu khi đổi set.
  const menuPackageId = source?.menuPackageId ?? null;
  const menu = useQuery({
    queryKey: ['quote-price-menu', menuPackageId],
    queryFn: () => fetchMenuPackage(menuPackageId!),
    enabled: menuPackageId != null,
    staleTime: 60_000,
  });

  const usageDate = addDays(detail.startDate, dayNumber - 1);

  if (!source) {
    return (
      <div className={styles.panel}>
        <PanelHeading tag={manual ? 'Nhập tay' : undefined} action={ask} />
        {linkedId != null && linked.isPending ? (
          <p className={styles.muted} role="status">
            Đang tải nguồn giá…
          </p>
        ) : linkedId != null && linked.error ? (
          <div className={styles.muted} role="alert">
            Chưa tải được nguồn giá.{' '}
            <button type="button" className={styles.linkButton} onClick={() => void linked.refetch()}>
              Thử lại
            </button>
          </div>
        ) : (
          <div className={styles.empty}>
            <p>
              {manual
                ? 'Giá đang nhập tay nên chưa có hợp đồng để đối chiếu. Dòng này sẽ bị gắn cờ nguồn rủi ro.'
                : 'Chọn một giá trong Kho giá để xem hợp đồng, hiệu lực và điều kiện ngay tại đây.'}
            </p>
            <p className={styles.muted}>Ngày dùng dịch vụ: {formatDate(usageDate)}</p>
          </div>
        )}
      </div>
    );
  }

  const currency = source.currencyCode ?? detail.currencyCode;
  const net = source.netPrice ?? source.offerPrice ?? source.unitPrice ?? 0;
  const converted = currency === detail.currencyCode ? net : net / detail.exchangeRate;
  const costMismatch = Math.abs(converted - cost) > 0.005;
  const inRange =
    source.validFrom && source.validTo ? isWithin(usageDate, source.validFrom, source.validTo) : null;
  const { note, url: referenceUrl } = splitPriceSource(source.conditions ?? null);
  const addendum = contract.data?.addenda.find((a) => a.id === source.contractAddendumId);
  const contractUrl = safeUrl(contract.data?.documentUrl);
  const addendumUrl = safeUrl(addendum?.documentUrl);
  const sourceUrl = safeUrl(referenceUrl);
  const surcharges = [
    source.singleSupplement != null && `Phụ thu phòng đơn: ${money(source.singleSupplement, currency)}`,
    source.focFreeQuantity != null &&
      source.focPaidQuantity != null &&
      `FOC: ${source.focPaidQuantity} trả tiền tặng ${source.focFreeQuantity}`,
    source.extraKmPrice != null && `Km phát sinh: ${money(source.extraKmPrice, currency)}/km`,
  ].filter((line): line is string => typeof line === 'string');

  return (
    <div className={styles.panel}>
      <PanelHeading tag="Kho giá" action={ask} />
      <div className={styles.identity}>
        <strong>{source.serviceName || source.supplierName}</strong>
        {source.serviceName && source.supplierName && <span>{source.supplierName}</span>}
      </div>

      {menuPackageId != null && (
        <MenuBlock
          menu={menu.data}
          loading={menu.isPending}
          failed={!!menu.error}
          guests={detail.payingGuestCount + detail.focGuestCount}
        />
      )}

      <section className={styles.block} aria-label="Giá nguồn">
        <div className={styles.price}>
          <span className={styles.amount}>{money(net, currency)}</span>
          <span className={styles.muted}>/{source.pricingUnit}</span>
        </div>
        {source.offerPrice != null && source.unitPrice != null && (
          <p className={styles.muted}>Giá offer · giá chung {money(source.unitPrice, currency)}</p>
        )}
        {currency !== detail.currencyCode && (
          <p className={styles.muted}>≈ {money(converted, detail.currencyCode)} theo tỷ giá báo giá</p>
        )}
        {costMismatch && (
          <p className={styles.warn}>
            <AlertTriangle aria-hidden="true" />
            Giá vốn trên dòng ({money(cost, detail.currencyCode)}) khác giá nguồn.
          </p>
        )}
      </section>

      <section className={styles.block} aria-label="Hiệu lực">
        <h4>Hiệu lực</h4>
        {source.validFrom && source.validTo && (
          <p>
            {formatDate(source.validFrom)} – {formatDate(source.validTo)}
          </p>
        )}
        {inRange === true && (
          <p className={styles.ok}>
            <CheckCircle2 aria-hidden="true" />
            Áp dụng cho ngày dùng {formatDate(usageDate)}
          </p>
        )}
        {inRange === false && (
          <p className={styles.warn}>
            <AlertTriangle aria-hidden="true" />
            Ngày dùng {formatDate(usageDate)} nằm ngoài hiệu lực
          </p>
        )}
      </section>

      <section className={styles.block} aria-label="Hợp đồng">
        <h4>Hợp đồng</h4>
        {contractId == null ? (
          <p className={styles.muted}>Giá công bố, không gắn hợp đồng.</p>
        ) : (
          <>
            <p>
              {source.contractNumber ?? contract.data?.contractNumber ?? `HĐ #${contractId}`}
              {(source.contractValidTo ?? contract.data?.validTo) && (
                <span className={styles.muted}>
                  {' '}
                  · hết hạn {formatDate(source.contractValidTo ?? contract.data?.validTo)}
                </span>
              )}
            </p>
            {contract.data?.negotiating && <p className={styles.warn}>Hợp đồng đang đàm phán</p>}
            {addendum && (
              <p className={styles.muted}>
                Phụ lục {addendum.addendumNumber} ({formatDate(addendum.validFrom)} –{' '}
                {formatDate(addendum.validTo)})
              </p>
            )}
            {contract.isPending ? (
              <p className={styles.muted}>Đang tải file hợp đồng…</p>
            ) : contract.error ? (
              <p className={styles.muted}>Chưa tải được hợp đồng.</p>
            ) : (
              <div className={styles.links}>
                {contractUrl && <DocLink href={contractUrl} label="Mở file hợp đồng" />}
                {addendumUrl && <DocLink href={addendumUrl} label="Mở file phụ lục" />}
                {!contractUrl && !addendumUrl && <p className={styles.muted}>Hợp đồng chưa đính kèm file.</p>}
              </div>
            )}
          </>
        )}
      </section>

      {(note || sourceUrl) && (
        <section className={styles.block} aria-label="Điều kiện giá">
          <h4>Điều kiện</h4>
          {note && <p className={styles.note}>{note}</p>}
          {sourceUrl && <DocLink href={sourceUrl} label="Tài liệu nguồn" />}
        </section>
      )}

      {surcharges.length > 0 && (
        <section className={styles.block} aria-label="Phụ thu và FOC">
          <h4>Phụ thu, FOC</h4>
          <ul className={styles.list}>
            {surcharges.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </section>
      )}

      {source.updatedAt && (
        <p className={styles.footnote}>Cập nhật giá lần cuối {formatDateTime(source.updatedAt)}</p>
      )}
    </div>
  );
}

/** Bữa · khách tối thiểu · nội dung menu (cùng dữ liệu tab Dịch vụ của NCC nhà hàng). */
function MenuBlock({
  menu,
  loading,
  failed,
  guests,
}: {
  menu?: PriceSourceMenu;
  loading: boolean;
  failed: boolean;
  guests: number;
}) {
  const meal = menu?.mealType ? MEAL_TYPE_LABELS[menu.mealType.toLowerCase() as MealType] : undefined;
  const minimum = menu ? (menu.minimumGuests ?? menu.menuItems?.minPax ?? null) : null;
  const content = menu?.menuContent?.trim() || menu?.menuItems?.items.map((i) => i.name).join(', ') || null;
  const facts = [meal, minimum ? `Tối thiểu ${minimum} khách` : undefined].filter(Boolean);
  return (
    <section className={styles.block} aria-label="Menu">
      <h4>Menu</h4>
      {loading ? (
        <p className={styles.muted}>Đang tải menu…</p>
      ) : failed || !menu ? (
        <p className={styles.muted}>Chưa tải được menu.</p>
      ) : (
        <>
          {facts.length > 0 && <p>{facts.join(' · ')}</p>}
          <p className={styles.note}>{content ?? 'Chưa nhập nội dung menu.'}</p>
          {minimum != null && guests > 0 && guests < minimum && (
            <p className={styles.warn}>
              <AlertTriangle aria-hidden="true" />
              Đoàn {guests} khách, ít hơn tối thiểu {minimum} khách của set này.
            </p>
          )}
        </>
      )}
    </section>
  );
}

function PanelHeading({ tag, action }: { tag?: string; action?: ReactNode }) {
  return (
    <div className={styles.heading}>
      <h3>Nguồn giá</h3>
      <span className="flex items-center gap-1.5">
        {tag && <span className={styles.tag}>{tag}</span>}
        {action}
      </span>
    </div>
  );
}

function DocLink({ href, label }: { href: string; label: string }) {
  return (
    <a className={styles.docLink} href={href} target="_blank" rel="noopener noreferrer">
      <FileText aria-hidden="true" />
      <span>{label}</span>
      <ExternalLink aria-hidden="true" className={styles.external} />
      <span className="sr-only">(mở tab mới)</span>
    </a>
  );
}
