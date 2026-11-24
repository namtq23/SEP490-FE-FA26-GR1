import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { GuestList } from './GuestList';
import { GuestForm } from './OperationsForms';
import { VisaGuestImport } from './VisaGuestImport';
import type { Detail, Request, Rate } from './types';
import s from './operations-styles';
export function VisaWorkspace({
  group,
  req,
  rates,
  save,
  pending,
}: {
  group: Detail;
  req: Request;
  rates: Rate[];
  save: (path: string, input: object, method?: 'post' | 'patch' | 'delete') => Promise<unknown>;
  pending: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [ids, setIds] = useState<number[]>([]);
  const [rateId, setRateId] = useState<number | null>(null);
  const [revision, setRevision] = useState(req.revision);
  const editable = ['ACCEPTED', 'NEEDS_INFO'].includes(req.status);
  const validRates = rates.filter(
    (r) => r.validFrom <= group.startDate && (!r.validUntil || r.validUntil >= group.startDate),
  );
  return (
    <section className={s.card} aria-label="Chuẩn hoá hồ sơ visa">
      <h2>Hồ sơ khách · Visa và thông tin đi tour</h2>
      <GuestList
        group={group}
        pending={pending}
        update={(id, input) => save(`/group-operations/${group.id}/guests/${id}`, input, 'patch')}
        remove={(id) => save(`/group-operations/${group.id}/guests/${id}`, {}, 'delete')}
      />
      {editable && (
        <>
          <GuestForm group={group} save={save} pending={pending} />
          <VisaGuestImport groupId={group.id} revision={req.revision} save={save} pending={pending} />
          {!editing ? (
            <Button
              variant="outline"
              onClick={() => {
                setIds(req.details.guestIds);
                setRateId(req.details.rateId);
                setRevision(req.revision);
                setEditing(true);
              }}
            >
              Chọn khách & giá visa
            </Button>
          ) : (
            <form
              className={s.form}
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
                )
                  setEditing(false);
              }}
            >
              <label className={s.wide}>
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
              <fieldset className={`${s.card} ${s.wide}`}>
                <legend>Khách làm visa ({ids.length})</legend>
                {group.guests
                  .filter((g) => g.needsVisa)
                  .map((g) => (
                    <label className={s.inline} key={g.id}>
                      <input
                        type="checkbox"
                        checked={ids.includes(g.id)}
                        onChange={(e) =>
                          setIds(e.target.checked ? [...ids, g.id] : ids.filter((id) => id !== g.id))
                        }
                      />
                      {g.fullName} · {g.nationality || 'Chưa rõ quốc tịch'}
                    </label>
                  ))}
              </fieldset>
              {revision !== req.revision && (
                <p role="alert" className={s.error}>
                  Hồ sơ đã thay đổi. Đóng và mở lại phần chọn khách.
                </p>
              )}
              <div className={s.actions}>
                <Button disabled={pending || (ids.length > 0 && !rateId) || revision !== req.revision}>
                  {ids.length ? 'Lưu danh sách & giá visa' : 'Bỏ danh sách đã chuẩn bị'}
                </Button>
                <Button type="button" variant="outline" onClick={() => setEditing(false)}>
                  Đóng
                </Button>
              </div>
            </form>
          )}
        </>
      )}
    </section>
  );
}
