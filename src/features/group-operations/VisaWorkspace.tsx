import { useState } from 'react';
import { ListChecks, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { GroupSharedSheet } from './GroupSharedSheet';
import { GuestList } from './GuestList';
import { VisaGuestImport } from './VisaGuestImport';
import type { Detail, Request, Rate } from './types';
import s from './operations-styles';
export function VisaWorkspace({
  group,
  req,
  rates,
  save,
  pending,
  onPrepared,
}: {
  group: Detail;
  req: Request;
  rates: Rate[];
  save: (path: string, input: object, method?: 'post' | 'patch' | 'delete') => Promise<unknown>;
  pending: boolean;
  /** Lưu xong danh sách và giá: việc tiếp theo nằm ở phiếu visa (chờ Seller xác nhận với partner). */
  onPrepared?: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [sharedOpen, setSharedOpen] = useState(false);
  const [ids, setIds] = useState<number[]>([]);
  const [rateId, setRateId] = useState<number | null>(null);
  const [revision, setRevision] = useState(req.revision);
  const editable = ['ACCEPTED', 'NEEDS_INFO'].includes(req.status);
  const validRates = rates.filter(
    (r) => r.validFrom <= group.startDate && (!r.validUntil || r.validUntil >= group.startDate),
  );
  const rate = validRates.find((r) => r.id === rateId);
  return (
    <section className={s.tabPanel} aria-label="Chuẩn hoá hồ sơ visa">
      <GuestList
        group={group}
        pending={pending}
        create={editable ? (input) => save(`/group-operations/${group.id}/guests`, input) : undefined}
        update={(id, input) => save(`/group-operations/${group.id}/guests/${id}`, input, 'patch')}
        remove={(id) => save(`/group-operations/${group.id}/guests/${id}`, {}, 'delete')}
        selection={editing ? { ids, onChange: setIds } : undefined}
        actions={
          editable && (
            <>
              <Button
                size="sm"
                variant="outline"
                disabled={pending || !group.guests.length}
                title={
                  group.guests.length
                    ? undefined
                    : 'Thêm khách đầu tiên trước — giá trị chung lấy theo hồ sơ khách đã nhập'
                }
                onClick={() => setSharedOpen(true)}
              >
                <Users aria-hidden /> Thông tin chung
              </Button>
              <VisaGuestImport
                groupId={group.id}
                guests={group.guests}
                revision={req.revision}
                save={save}
                pending={pending}
              />
              {!editing && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={pending}
                  onClick={() => {
                    setIds(req.details.guestIds);
                    setRateId(req.details.rateId);
                    setRevision(req.revision);
                    setEditing(true);
                  }}
                >
                  <ListChecks aria-hidden /> Chọn khách & giá visa
                </Button>
              )}
            </>
          )
        }
      />
      {editable && editing && (
        <form
          className={s.selectionBar}
          aria-label="Danh sách khách làm visa và giá"
          onSubmit={async (e) => {
            e.preventDefault();
            if (
              await save(`/group-operation-requests/${req.id}/actions`, {
                action: 'PREPARE',
                guestIds: ids,
                rateId,
                revision,
                body: 'Nhân viên visa chuẩn bị danh sách và giá để seller xác nhận với partner',
              })
            ) {
              setEditing(false);
              if (ids.length) onPrepared?.();
            }
          }}
        >
          <p>
            <strong>Đã chọn {ids.length} khách</strong>
            {rate && ids.length > 0 && (
              <span className={s.muted}>
                {' '}
                · {ids.length} × {rate.unitPrice} = {Math.round(ids.length * rate.unitPrice * 100) / 100}{' '}
                {rate.currencyCode}
              </span>
            )}
          </p>
          <label>
            Giá visa nội bộ
            <select
              required={ids.length > 0}
              value={rateId ?? ''}
              onChange={(e) => setRateId(Number(e.target.value) || null)}
            >
              <option value="">Chọn giá visa</option>
              {validRates.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} · {r.unitPrice} {r.currencyCode}/khách
                </option>
              ))}
            </select>
          </label>
          <div className={s.actions}>
            <Button disabled={pending || (ids.length > 0 && !rateId) || revision !== req.revision}>
              {ids.length ? 'Lưu danh sách & giá visa' : 'Bỏ danh sách đã chuẩn bị'}
            </Button>
            <Button type="button" variant="outline" onClick={() => setEditing(false)}>
              Đóng
            </Button>
          </div>
          {revision !== req.revision && (
            <p role="alert" className={`${s.error} ${s.wide}`}>
              Hồ sơ đã thay đổi. Đóng và mở lại phần chọn khách.
            </p>
          )}
        </form>
      )}
      {editable && (
        <GroupSharedSheet
          open={sharedOpen}
          onOpenChange={setSharedOpen}
          group={group}
          update={(id, input) => save(`/group-operations/${group.id}/guests/${id}`, input, 'patch')}
        />
      )}
    </section>
  );
}
