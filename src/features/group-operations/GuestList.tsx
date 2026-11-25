import { useState, type ReactNode } from 'react';
import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { countryLabel } from '@/lib/countries';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { RowMenu } from '@/components/common/RowMenu';
import type { Detail, Guest } from './types';
import { labels } from './types';
import s from './operations-styles';
import { GuestSheet, type GuestSheetState } from './GuestSheet';
import { evisaRequiredCount } from './evisa-fields';
import { exportGuestWorkbook } from './guest-export';
import { downloadBlob } from '@/lib/xlsx';
const signature = (guests: Guest[]) =>
  JSON.stringify(
    guests.map((g) => [
      g.id,
      g.fullName,
      g.nationality,
      g.needsVisa,
      g.documentNote,
      g.visaStatus,
      g.profile,
    ]),
  );
type Filter = 'ALL' | 'MISSING' | 'COMPLETE';
const filters: [Filter, string][] = [
  ['ALL', 'Tất cả'],
  ['MISSING', 'Thiếu hồ sơ'],
  ['COMPLETE', 'Đủ thông tin'],
];
const missingCount = (g: Guest) => (g.needsVisa ? (g.evisaMissingFields?.length ?? 0) : 0);
/** Chọn khách làm visa ngay trên bảng (thay khung checkbox riêng bên dưới). */
export interface GuestSelection {
  ids: number[];
  onChange: (ids: number[]) => void;
}
export function GuestList({
  group,
  pending,
  create,
  update,
  remove,
  actions,
  selection,
}: {
  group: Detail;
  pending: boolean;
  /** Có = hiện nút "Thêm khách" (mở ngăn phải). */
  create?: (input: object) => Promise<unknown>;
  update: (id: number, input: object) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
  /** Nút thêm trên thanh công cụ (vd Nhập Excel, Chọn khách & giá). */
  actions?: ReactNode;
  selection?: GuestSelection;
}) {
  const [sheet, setSheet] = useState<GuestSheetState>(null);
  const [deleting, setDeleting] = useState<Guest | null>(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [notice, setNotice] = useState<{ text: string; signature: string } | null>(null);
  const [filter, setFilter] = useState<Filter>('ALL');
  const [search, setSearch] = useState('');
  const setMessage = (text: string, result?: unknown) => {
    if (!text) {
      setNotice(null);
      return;
    }
    if (result && typeof result === 'object' && 'guests' in result)
      setNotice({ text, signature: signature((result as Detail).guests) });
  };
  const blocked =
    group.canSell ||
    !group.requests.some((req) => req.kind === 'VISA' && ['ACCEPTED', 'NEEDS_INFO'].includes(req.status));
  const linked = (id: number) =>
    group.requests.filter((req) => req.kind === 'VISA' && req.details.guestIds.includes(id));
  const editable = (g: Guest) => !blocked && ['MISSING', 'READY'].includes(g.visaStatus);
  const open = (next: GuestSheetState) => {
    setError('');
    setMessage('');
    setSheet(next);
  };
  const query = search.trim().toLocaleLowerCase();
  const shown = group.guests.filter(
    (g) =>
      (filter === 'ALL' || (filter === 'MISSING') === missingCount(g) > 0) &&
      (!query ||
        g.fullName.toLocaleLowerCase().includes(query) ||
        (g.profile?.passportNumber ?? '').toLocaleLowerCase().includes(query)),
  );
  const missingTotal = group.guests.filter((g) => missingCount(g) > 0).length;
  const selectable = group.guests.filter((g) => g.needsVisa);
  const allSelected =
    !!selection && selectable.length > 0 && selectable.every((g) => selection.ids.includes(g.id));
  return (
    <section aria-label="Danh sách khách của đoàn" id="group-guest-list" className={s.guestList}>
      <div className={s.toolbar}>
        <h3>
          Danh sách khách ({group.guests.length})
          {missingTotal > 0 && <span className={s.badge}> {missingTotal} thiếu hồ sơ</span>}
        </h3>
        <div className={s.actions}>
          {create && (
            <Button size="sm" disabled={pending || blocked} onClick={() => open({ mode: 'add' })}>
              <Plus aria-hidden /> Thêm khách
            </Button>
          )}
          {actions}
          <Button
            variant="outline"
            size="sm"
            disabled={pending || exporting || !group.guests.length}
            onClick={async () => {
              setExporting(true);
              setExportError('');
              try {
                downloadBlob(
                  await exportGuestWorkbook(group.id, group.guests),
                  `khach-doan-${group.id}.xlsx`,
                );
              } catch (e) {
                setExportError(e instanceof Error ? e.message : 'Không xuất được Excel');
              } finally {
                setExporting(false);
              }
            }}
          >
            {exporting ? 'Đang xuất…' : 'Xuất Excel'}
          </Button>
        </div>
      </div>
      {group.guests.length > 5 && (
        <div className={s.filterBar}>
          <div role="group" aria-label="Lọc khách" className={s.chips}>
            {filters.map(([value, label]) => (
              <Button
                key={value}
                size="sm"
                variant={filter === value ? 'default' : 'outline'}
                aria-pressed={filter === value}
                onClick={() => setFilter(value)}
              >
                {label}
              </Button>
            ))}
          </div>
          <label className={s.search}>
            <Search aria-hidden className="size-4 text-ink-3" />
            <span className="sr-only">Tìm khách</span>
            <input
              type="search"
              value={search}
              placeholder="Tìm theo tên hoặc số hộ chiếu"
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
        </div>
      )}
      {exportError && (
        <p role="alert" className={s.error}>
          {exportError}
        </p>
      )}
      {notice && notice.signature === signature(group.guests) && (
        <p role="status" className={s.notice}>
          {notice.text}
        </p>
      )}
      <div className={s.table}>
        <table>
          <thead>
            <tr>
              {selection && (
                <th className={s.checkCell}>
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả khách làm visa"
                    checked={allSelected}
                    onChange={(e) => selection.onChange(e.target.checked ? selectable.map((g) => g.id) : [])}
                  />
                </th>
              )}
              <th>Khách</th>
              <th>Quốc tịch</th>
              <th>Hồ sơ e-visa</th>
              <th>Visa</th>
              <th>
                <span className="sr-only">Thao tác</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {shown.map((g) => {
              const missing = missingCount(g);
              const done = Math.max(0, evisaRequiredCount - missing);
              return (
                <tr key={g.id}>
                  {selection && (
                    <td className={s.checkCell}>
                      <input
                        type="checkbox"
                        aria-label={`Chọn ${g.fullName} làm visa`}
                        disabled={!g.needsVisa}
                        checked={selection.ids.includes(g.id)}
                        onChange={(e) =>
                          selection.onChange(
                            e.target.checked
                              ? [...selection.ids, g.id]
                              : selection.ids.filter((id) => id !== g.id),
                          )
                        }
                      />
                    </td>
                  )}
                  <td>
                    <button
                      type="button"
                      className={s.linkButton}
                      onClick={() => open({ mode: 'view', guest: g })}
                    >
                      {g.fullName}
                    </button>
                    <p className={s.muted}>
                      {g.profile?.passportNumber || 'Chưa có hộ chiếu'} ·{' '}
                      {g.profile?.dateOfBirth || 'Chưa có ngày sinh'}
                    </p>
                  </td>
                  <td>{countryLabel(g.nationality) || '—'}</td>
                  <td>
                    {!g.needsVisa ? (
                      <span className={s.muted}>Không làm visa</span>
                    ) : missing ? (
                      <div
                        className={s.progress}
                        title={g.evisaMissingFields?.join(', ')}
                        aria-label={`Hồ sơ còn thiếu ${missing} mục`}
                      >
                        <meter min={0} max={evisaRequiredCount} value={done} />
                        <span>Thiếu {missing}</span>
                      </div>
                    ) : (
                      <span className={s.ok}>✓ Đủ thông tin</span>
                    )}
                  </td>
                  <td>{g.needsVisa ? labels[g.visaStatus] : '—'}</td>
                  <td>
                    <div className={s.rowActions}>
                      {editable(g) && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={pending}
                          onClick={() => open({ mode: 'edit', guest: g })}
                        >
                          <Pencil aria-hidden /> {missing ? 'Bổ sung' : 'Sửa'}
                        </Button>
                      )}
                      <RowMenu
                        label={`Thao tác với ${g.fullName}`}
                        items={[
                          {
                            key: 'view',
                            label: 'Xem hồ sơ',
                            icon: Eye,
                            onSelect: () => open({ mode: 'view', guest: g }),
                          },
                          {
                            key: 'delete',
                            label: 'Xoá khỏi đoàn',
                            icon: Trash2,
                            destructive: true,
                            separatorBefore: true,
                            hidden: !editable(g),
                            disabledReason: pending
                              ? 'Đang lưu'
                              : linked(g.id).length
                                ? 'Bỏ chọn và lưu danh sách làm visa trước khi xoá'
                                : undefined,
                            onSelect: () => {
                              setDeleting(g);
                              setError('');
                              setMessage('');
                            },
                          },
                        ]}
                      />
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {group.guests.length === 0 ? (
        <p className={s.muted}>Chưa có khách. Bấm “Thêm khách” hoặc nhập từ Excel.</p>
      ) : (
        !shown.length && <p className={s.muted}>Không có khách khớp bộ lọc.</p>
      )}
      <GuestSheet
        state={sheet}
        group={group}
        pending={pending}
        create={(input) => create?.(input) ?? Promise.resolve(null)}
        update={update}
        onClose={() => setSheet(null)}
        onSaved={(text, result) => setMessage(text, result)}
      />
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(open) => {
          if (!open && !pending) setDeleting(null);
        }}
        title="Xoá khách khỏi đoàn?"
        description={`Xoá ${deleting?.fullName ?? ''} khỏi danh sách khách. Thao tác không sửa báo giá hoặc số khách đã chốt trong báo giá.`}
        confirmLabel="Xoá khách"
        destructive
        pending={pending}
        onConfirm={() => {
          if (!deleting) return;
          void remove(deleting.id).then((result) => {
            if (result) {
              setDeleting(null);
              if (sheet && sheet.mode !== 'add' && sheet.guest.id === deleting.id) setSheet(null);
              setMessage('Đã xoá khách khỏi danh sách.', result);
            } else setError('Chưa xoá được. Dữ liệu được giữ nguyên; xem thông báo lỗi trên trang.');
          });
        }}
      >
        {error && (
          <p role="alert" className={s.error}>
            {error}
          </p>
        )}
      </ConfirmDialog>
    </section>
  );
}
