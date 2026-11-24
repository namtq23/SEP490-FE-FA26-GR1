import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import type { Detail, Guest } from './types';
import { labels } from './types';
import s from './operations-styles';
import { GuestEditor } from './GuestEditor';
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
export function GuestList({
  group,
  pending,
  update,
  remove,
}: {
  group: Detail;
  pending: boolean;
  update: (id: number, input: object) => Promise<unknown>;
  remove: (id: number) => Promise<unknown>;
}) {
  const [editing, setEditing] = useState<Guest | null>(null);
  const [readOnly, setReadOnly] = useState(false);
  const [deleting, setDeleting] = useState<Guest | null>(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [notice, setNotice] = useState<{ text: string; signature: string } | null>(null);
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
  return (
    <section aria-label="Danh sách khách của đoàn" id="group-guest-list">
      <div className={s.toolbar}>
        <h3>Danh sách khách của đoàn ({group.guests.length})</h3>
        <Button
          variant="outline"
          size="sm"
          disabled={pending || exporting || !group.guests.length}
          onClick={async () => {
            setExporting(true);
            setExportError('');
            try {
              downloadBlob(await exportGuestWorkbook(group.id, group.guests), `khach-doan-${group.id}.xlsx`);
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
              <th>Khách</th>
              <th>Quốc tịch</th>
              <th>Visa / hồ sơ e-visa</th>
              <th>Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {group.guests.map((g) => (
              <tr key={g.id}>
                <td>
                  {g.fullName}
                  <p className={s.muted}>
                    {g.profile?.passportNumber || 'Chưa có hộ chiếu'} ·{' '}
                    {g.profile?.dateOfBirth || 'Chưa có ngày sinh'}
                  </p>
                </td>
                <td>{g.nationality}</td>
                <td>
                  {g.needsVisa ? labels[g.visaStatus] : 'Không sử dụng visa'}
                  {g.needsVisa && !!g.evisaMissingFields?.length && (
                    <p className={s.muted}>Còn thiếu / cần kiểm tra {g.evisaMissingFields.length} mục</p>
                  )}
                </td>
                <td>
                  <div className={s.actions}>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending}
                      onClick={() => {
                        setEditing(g);
                        setReadOnly(true);
                        setError('');
                        setMessage('');
                      }}
                    >
                      Xem hồ sơ
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending || !editable(g)}
                      onClick={() => {
                        setEditing(g);
                        setReadOnly(false);
                        setError('');
                        setMessage('');
                      }}
                    >
                      Sửa
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={pending || !editable(g) || linked(g.id).length > 0}
                      title={
                        linked(g.id).length ? 'Bỏ chọn và lưu danh sách làm visa trước khi xoá' : undefined
                      }
                      onClick={() => {
                        setDeleting(g);
                        setError('');
                        setMessage('');
                      }}
                    >
                      Xoá
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {group.guests.length === 0 && <p>Chưa có khách. Thêm khách bằng form bên dưới.</p>}
      {editing && (
        <GuestEditor
          key={editing.id + ':' + readOnly}
          group={group}
          guest={editing}
          pending={pending}
          readOnly={readOnly}
          save={(input) => update(editing.id, input)}
          onSaved={(result) => {
            setEditing(null);
            setMessage('Đã lưu hồ sơ e-visa.', result);
          }}
          onCancel={() => setEditing(null)}
        />
      )}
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
              if (editing?.id === deleting.id) setEditing(null);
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
