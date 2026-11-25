import { Fragment, useEffect, useState } from 'react';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { ComparisonInlineRow } from './ComparisonInlineRow';
import {
  inlineRowKey,
  isInlineDraftVersion,
  type InlineDraft,
  type InlineField,
} from '../../utils/comparison-inline';
import { Link, useSearchParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { httpClient } from '@/lib/http-client';
import { Button } from '@/components/ui/button';
import type { QuotationVersion } from '../../hooks/use-quotation-versions';
import { useQuotationCollaborators } from '../../hooks/use-quotation-access';
import type { BackendQuotationDetail } from '../../services/quotation-detail.api';
import {
  compareQuotationHeaders,
  compareQuotationVersions,
  type ComparedField,
  type DiffKind,
} from '../../utils/version-comparison';
import styles from './QuotationComparison.module.css';

const labels: Record<DiffKind, string> = {
  added: 'Thêm',
  removed: 'Bỏ',
  changed: 'Thay đổi',
  unchanged: 'Không đổi',
};
const status: Record<string, string> = {
  DRAFT: 'Nháp',
  READY: 'Nháp',
  SENT: 'Đã gửi',
  CONFIRMED: 'Đã xác nhận',
  CANCELLED: 'Đã huỷ',
  ARCHIVED: 'Lưu trữ',
  UNDER_REVIEW: 'Đang xem xét',
};
const words: Record<string, string> = {
  REPOSITORY: 'Kho giá',
  ESTIMATE: 'Ước tính',
  REQUESTED: 'Chờ giá',
  ROOM: 'Phòng',
  PERSON: 'Khách',
  PAX: 'Khách',
  TICKET: 'Vé',
  MEAL: 'Suất',
  VEHICLE: 'Xe',
  TRIP: 'Chuyến',
  PACKAGE: 'Gói',
  HOTEL: 'Lưu trú',
  RESTAURANT: 'Nhà hàng',
  ACCOMMODATION: 'Lưu trú',
  DINING: 'Nhà hàng',
  ATTRACTION: 'Cảnh điểm',
  TRANSPORT: 'Vận chuyển',
  VISA: 'Visa',
};
const number = (n: number, digits: number) =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: digits }).format(n);
function value(v: ComparedField['before'], currency?: string) {
  if (v === null || v === undefined || v === '') return '—';
  if (typeof v === 'boolean') return v ? 'Có' : 'Không';
  return typeof v === 'number'
    ? `${number(v, currency ? 2 : 8)}${currency ? ` ${currency}` : ''}`
    : (words[v] ?? v);
}
function useDetail(id: number) {
  return useQuery({
    queryKey: ['quotes', 'comparison', id],
    queryFn: () => httpClient.get<BackendQuotationDetail>(`/quotations/${id}`),
    refetchOnWindowFocus: 'always',
    refetchOnMount: 'always',
  });
}
export function QuotationComparison({
  currentId,
  appliedId,
  versions,
}: {
  currentId: number;
  appliedId: number | null;
  versions: QuotationVersion[];
}) {
  const { can, user } = usePermissions();
  const [drafts, setDrafts] = useState<Record<string, InlineDraft>>({});
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const dirtyCount = Object.keys(drafts).length;
  useEffect(() => {
    if (!dirtyCount) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirtyCount]);
  const clearDraft = (key: string) =>
    setDrafts((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  // Người được cấp quyền áp dụng cho cả mã báo giá → mọi phiên bản trong trang so sánh.
  const collaborators = useQuotationCollaborators(String(currentId));
  const mayManage = (detail: BackendQuotationDetail) =>
    !!user &&
    (String(detail.createdBy) === String(user.id) ||
      (collaborators.data ?? []).some((c) => String(c.userId) === String(user.id)));
  const editable = (detail: BackendQuotationDetail) =>
    isInlineDraftVersion(detail) && can('quotes.edit') && mayManage(detail);
  const initial = versions.some((v) => v.id === appliedId) ? appliedId! : currentId;
  const [params, setParams] = useSearchParams();
  const selected = (key: string, fallback: number) => {
    const id = Number(params.get(key));
    return versions.some((v) => v.id === id) ? id : fallback;
  };
  const left = selected('left', initial);
  const right = selected(
    'right',
    currentId !== initial ? currentId : (versions.find((v) => v.id !== initial)?.id ?? initial),
  );
  const changesOnly = params.get('all') !== '1';
  const update = (values: Record<string, string>) => {
    const next = new URLSearchParams(params);
    Object.entries(values).forEach(([key, value]) => next.set(key, value));
    // Commit each picker change before another control can update the same URL.
    setParams(next, { replace: true, flushSync: true });
  };
  const returnPath = `/quotes/${currentId}${params.get('from') === 'program' ? '/program' : ''}`;
  const a = useDetail(left),
    b = useDetail(right);
  const sameFamily = a.data && b.data && a.data.quotationNumber === b.data.quotationNumber;
  const lines = sameFamily ? compareQuotationVersions(a.data!, b.data!) : [];
  const headers = sameFamily ? compareQuotationHeaders(a.data!, b.data!) : [];
  const shown = changesOnly ? lines.filter((l) => l.kind !== 'unchanged') : lines;
  const version = (id: number) => versions.find((v) => v.id === id)?.versionNumber;
  return (
    <section className={styles.page} aria-label="So sánh phiên bản báo giá">
      <div className={styles.pinned}>
        <header className={styles.heading}>
          <div>
            <p className={styles.note}>{a.data?.quotationNumber ?? 'Báo giá'}</p>
            <h1>So sánh phiên bản báo giá</h1>
            <p className={styles.note}>
              Mỗi dịch vụ có hai hàng phiên bản trên–dưới. Sửa trực tiếp ô của bản Nháp rồi lưu riêng từng
              hàng; bản đã gửi hoặc xác nhận chỉ xem.
            </p>
          </div>
          <div className={styles.actions}>
            <Button
              variant="outline"
              disabled={a.isFetching || b.isFetching || savingKey !== null}
              onClick={() => {
                void a.refetch();
                void b.refetch();
              }}
            >
              Làm mới dữ liệu
            </Button>
            <Button variant="outline" asChild>
              <Link
                to={returnPath}
                onClick={(event) => {
                  if (
                    savingKey !== null ||
                    (dirtyCount > 0 &&
                      !window.confirm('Có thay đổi chưa lưu. Bạn muốn rời trang và bỏ các thay đổi này?'))
                  )
                    event.preventDefault();
                }}
              >
                ← Quay lại báo giá
              </Link>
            </Button>
          </div>
        </header>
        <div className={styles.controls}>
          {[
            { label: 'Bản gốc', id: left, key: 'left' },
            { label: 'Bản đối chiếu', id: right, key: 'right' },
          ].map((c) => (
            <div key={c.label} className={styles.versionPicker}>
              <label>
                {c.label}
                <select
                  aria-label={c.label}
                  disabled={savingKey !== null}
                  value={c.id}
                  onChange={(e) => update({ [c.key]: e.target.value })}
                >
                  {versions.map((v) => (
                    <option key={v.id} value={v.id}>
                      v{v.versionNumber} · {status[v.status] ?? v.status}
                      {v.id === appliedId ? ' · đang áp dụng' : ''}
                    </option>
                  ))}
                </select>
              </label>
              {versions.find((v) => v.id === c.id)?.status !== 'ARCHIVED' && (
                <Link
                  target="_blank"
                  rel="noopener noreferrer"
                  to={`/quotes/${c.id}`}
                  aria-label={`Mở bản ${c.key === 'left' ? 'gốc' : 'đối chiếu'} v${version(c.id)} ở tab mới`}
                >
                  Mở v{version(c.id)} ở tab mới ↗
                </Link>
              )}
            </div>
          ))}
          <Button
            variant="outline"
            disabled={savingKey !== null}
            onClick={() => {
              update({ left: String(right), right: String(left) });
            }}
          >
            Đổi hai bên
          </Button>
        </div>
        {left !== right && sameFamily && !a.error && !b.error && (
          <div className={styles.summary}>
            {(['totalCostAmount', 'totalAmount', 'pricePerPerson'] as const).map((key, index) => (
              <article key={key}>
                <span>{['Tổng vốn', 'Tổng bán', 'Giá / khách'][index]}</span>
                <strong>
                  {value(a.data![key], a.data!.currencyCode)} → {value(b.data![key], b.data!.currencyCode)}
                </strong>
                <small>
                  {a.data!.currencyCode === b.data!.currencyCode
                    ? `Chênh lệch: ${b.data![key] - a.data![key] > 0 ? '+' : ''}${value(b.data![key] - a.data![key], b.data!.currencyCode)}`
                    : 'Khác tiền tệ — không tính chênh lệch'}
                </small>
              </article>
            ))}
          </div>
        )}
      </div>
      {dirtyCount > 0 && (
        <div className={styles.draftNotice} role="status">
          {dirtyCount} hàng chưa lưu. Số tiền chỉ cập nhật sau khi lưu. Chuyển phiên bản/bộ lọc vẫn giữ ô đang
          nhập trên trang này.{' '}
          <Button variant="outline" size="sm" disabled={savingKey !== null} onClick={() => setDrafts({})}>
            Bỏ tất cả sửa chưa lưu
          </Button>
        </div>
      )}
      <div className={styles.body} role="region" aria-label="Các dòng so sánh" tabIndex={0}>
        {left === right ? (
          <p role="status">Hãy chọn hai phiên bản khác nhau để so sánh.</p>
        ) : a.isPending || b.isPending ? (
          <p role="status">Đang tải nội dung hai phiên bản…</p>
        ) : a.error || b.error ? (
          <div role="alert">
            Chưa tải được dữ liệu so sánh.{' '}
            <Button
              variant="outline"
              onClick={() => {
                void a.refetch();
                void b.refetch();
              }}
            >
              Thử lại
            </Button>
          </div>
        ) : !sameFamily ? (
          <p role="alert">Hai phiên bản không thuộc cùng một báo giá.</p>
        ) : (
          <>
            {headers.length > 0 && (
              <details className={styles.headerChanges}>
                <summary>Thông tin đoàn thay đổi ({headers.length})</summary>
                {headers.map((f) => (
                  <p key={f.key}>
                    <strong>{f.label}:</strong> {value(f.before)} → {value(f.after)}
                  </p>
                ))}
              </details>
            )}
            <div className={styles.filters}>
              <div>
                {(Object.keys(labels) as DiffKind[]).map((k) => (
                  <span key={k}>
                    {labels[k]}: <strong>{lines.filter((l) => l.kind === k).length}</strong>
                  </span>
                ))}
              </div>
              <label>
                <input
                  type="checkbox"
                  disabled={savingKey !== null}
                  checked={changesOnly}
                  onChange={(e) => update({ all: e.target.checked ? '0' : '1' })}
                />{' '}
                Chỉ hiện dòng thay đổi
              </label>
            </div>
            {lines.some((l) => l.matching === 'position') && (
              <p className={styles.note}>
                Các dòng “Ghép theo vị trí” được đối chiếu theo ngày, loại và thứ tự; hãy kiểm tra vì có thể
                là hai dịch vụ khác nhau.
              </p>
            )}
            <div
              className={styles.tableWrap}
              role="region"
              aria-label="Bảng so sánh hai phiên bản"
              tabIndex={0}
            >
              <table className={styles.table}>
                <colgroup>
                  {Array.from({ length: 13 }, (_, i) => (
                    <col key={i} />
                  ))}
                </colgroup>
                <thead>
                  <tr>
                    {[
                      'Phiên bản',
                      'Dịch vụ / NCC',
                      'SL',
                      'Đơn vị',
                      'Lần/đêm',
                      'FOC NCC',
                      'SL vốn',
                      'SL bán',
                      'Giá vốn',
                      'Giá bán',
                      'Thành tiền đã lưu',
                      'Ghi chú',
                      'Lưu từng hàng',
                    ].map((label) => (
                      <th key={label} scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((line, i) => (
                    <Fragment key={String(line.before?.id ?? 'new') + '-' + String(line.after?.id ?? i)}>
                      {(i === 0 ||
                        (shown[i - 1].after ?? shown[i - 1].before)?.dayNumber !==
                          (line.after ?? line.before)?.dayNumber) && (
                        <tr className={styles.day}>
                          <th colSpan={13}>
                            Ngày {(line.after ?? line.before)?.dayNumber ?? 'chưa xếp'} ·{' '}
                            {(b.data!.itinerary ?? []).find(
                              (d) => d.dayNumber === (line.after ?? line.before)?.dayNumber,
                            )?.title ??
                              (a.data!.itinerary ?? []).find(
                                (d) => d.dayNumber === (line.after ?? line.before)?.dayNumber,
                              )?.title ??
                              'Dịch vụ'}
                          </th>
                        </tr>
                      )}
                      <tr className={styles.pairHeading} data-kind={line.kind}>
                        <th colSpan={13}>
                          <span className={styles.diffBadge} data-kind={line.kind}>
                            {labels[line.kind]}
                          </span>
                          {(line.after ?? line.before)?.name}
                          {line.matching === 'position' ? ' · Ghép theo vị trí' : ''}
                        </th>
                      </tr>
                      {(['before', 'after'] as const).map((side) => {
                        const detail = side === 'before' ? a.data! : b.data!;
                        const item = line[side];
                        const key = inlineRowKey(detail.id, item?.id ?? 0);
                        const change = (field: InlineField, value: string) =>
                          setDrafts((current) => {
                            const patch = { ...current[key] };
                            if (value === String(item?.[field] ?? '')) delete patch[field];
                            else patch[field] = value;
                            const next = { ...current };
                            if (Object.keys(patch).length) next[key] = patch;
                            else delete next[key];
                            return next;
                          });
                        return (
                          <ComparisonInlineRow
                            key={key}
                            detail={detail}
                            item={item}
                            line={line}
                            side={side}
                            editable={editable(detail)}
                            draft={drafts[key] ?? {}}
                            change={change}
                            saved={() => clearDraft(key)}
                            busy={savingKey !== null}
                            saving={savingKey === key}
                            setSaving={(saving) => setSavingKey(saving ? key : null)}
                          />
                        );
                      })}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
            {!shown.length && (
              <p className={styles.empty}>
                {lines.length
                  ? 'Không có dòng dịch vụ thay đổi. Bỏ chọn bộ lọc để xem tất cả.'
                  : 'Hai phiên bản chưa có dòng dịch vụ.'}
              </p>
            )}
            <p className={styles.note}>
              Ô có nền nhạt và vạch bên trái là dữ liệu khác nhau giữa hai bản đã lưu. Dữ liệu đang nhập chỉ
              được ghi khi bấm Lưu vào vN; Bỏ sửa sẽ giữ dữ liệu đã lưu. Để thay NCC, dịch vụ hoặc nguồn giá,
              bấm Đổi NCC / giá tại hàng Nháp. Phần này đối chiếu dịch vụ, phương án và thông tin đoàn, chưa
              đối chiếu nội dung bản in/điều khoản.
            </p>
          </>
        )}
      </div>
    </section>
  );
}
