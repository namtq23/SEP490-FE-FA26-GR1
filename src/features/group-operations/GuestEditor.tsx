import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/xlsx';
import { GuestProfileFields } from './GuestProfileFields';
import { GuestPhotoFields } from './GuestPhotoFields';
import { normalizeProfile, profileFromForm, profileProblems } from './guest-profile';
import type { Detail, Guest } from './types';
import s from './operations-styles';
import { GuestDetails } from './GuestDetails';
export function GuestEditor({
  group,
  guest,
  pending,
  readOnly = false,
  save,
  onSaved,
  onCancel,
}: {
  group: Detail;
  guest?: Guest;
  pending: boolean;
  readOnly?: boolean;
  save: (input: object) => Promise<unknown>;
  onSaved: (result: unknown) => void;
  onCancel?: () => void;
}) {
  const [error, setError] = useState('');
  const [uploading, setUploading] = useState(false);
  const profile = normalizeProfile(guest?.profile);
  const [verification, setVerification] = useState(readOnly ? profile.verification : '');
  const busy = pending || uploading;
  if (readOnly && guest) return <GuestDetails group={group} guest={guest} onClose={onCancel} />;
  return (
    <form
      className={`${s.card} ${s.form}`}
      noValidate
      aria-label={readOnly ? 'Xem hồ sơ e-visa' : guest ? 'Sửa thông tin khách' : 'Thêm hồ sơ e-visa'}
      onChangeCapture={(e) => {
        setError('');
        if (!(e.target instanceof Element) || e.target.getAttribute('name') !== 'verification')
          setVerification('');
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        if (readOnly || busy) return;
        setError('');
        const f = new FormData(e.currentTarget);
        const invalid = [...e.currentTarget.elements].find(
          (el) => el instanceof HTMLInputElement && !el.validity.valid,
        );
        if (invalid) {
          setError(
            'Kiểm tra lại ' + (invalid.closest('label')?.textContent?.trim() ?? 'thông tin đang nhập'),
          );
          return;
        }
        const input = {
          fullName: String(f.get('name') ?? '').trim(),
          nationality: String(f.get('nationality') ?? '').trim(),
          needsVisa: f.has('visa'),
          documentNote: String(f.get('note') ?? ''),
          profile: profileFromForm(f),
          ...(guest
            ? {
                previous: {
                  fullName: guest.fullName,
                  nationality: guest.nationality,
                  needsVisa: guest.needsVisa,
                  documentNote: guest.documentNote,
                  profile,
                },
              }
            : {}),
        };
        if (!input.fullName) {
          setError('Nhập họ tên trên hộ chiếu.');
          return;
        }
        const problems = profileProblems(input.profile);
        if (problems.length) {
          setError(problems.join(' · '));
          return;
        }
        const result = await save(input);
        if (result) onSaved(result);
        else setError('Chưa lưu được hồ sơ. Thông tin đang nhập được giữ lại.');
      }}
    >
      <div className={`${s.toolbar} ${s.wide}`}>
        <h3>
          {guest
            ? `${readOnly ? 'Hồ sơ e-visa' : 'Sửa hồ sơ'} · ${guest.fullName}`
            : 'Thêm hồ sơ khách làm e-visa'}
        </h3>
        {guest && readOnly && (
          <Button
            type="button"
            variant="outline"
            onClick={() =>
              downloadBlob(
                new Blob(
                  [
                    JSON.stringify(
                      {
                        fullName: guest.fullName,
                        nationality: guest.nationality,
                        profile: guest.profile,
                        documentNote: guest.documentNote,
                      },
                      null,
                      2,
                    ),
                  ],
                  { type: 'application/json' },
                ),
                `ho-so-evisa-khach-${guest.id}.json`,
              )
            }
          >
            Xuất thông tin JSON
          </Button>
        )}
      </div>
      {guest?.needsVisa && !!guest.evisaMissingFields?.length && (
        <details className={`${s.notice} ${s.wide}`}>
          <summary>Còn thiếu / cần kiểm tra {guest.evisaMissingFields.length} mục trong hồ sơ đã lưu</summary>
          <ul className={s.checklist}>
            {guest.evisaMissingFields.map((field) => (
              <li key={field}>{field}</li>
            ))}
          </ul>
        </details>
      )}
      <fieldset disabled={pending || readOnly} className={`${s.form} ${s.wide}`}>
        <label>
          Họ tên trên hộ chiếu (Latin)
          <input name="name" required maxLength={2000} defaultValue={guest?.fullName ?? ''} />
        </label>
        <label>
          Quốc tịch
          <input name="nationality" maxLength={200} defaultValue={guest?.nationality ?? ''} />
        </label>
        <GuestProfileFields profile={guest?.profile} group={group} useGroupDates={!readOnly} />
        <label className={s.inline}>
          <input name="visa" type="checkbox" defaultChecked={guest?.needsVisa ?? true} />
          Cần làm visa
        </label>
        <label>
          Đối chiếu hồ sơ
          <select name="verification" value={verification} onChange={(e) => setVerification(e.target.value)}>
            <option value="">Cần kiểm tra</option>
            <option value="CHECKED">Đã đối chiếu với hộ chiếu và tài liệu gốc</option>
          </select>
        </label>
        <label className={s.wide}>
          Ghi chú hồ sơ / thông tin cần partner bổ sung
          <textarea name="note" maxLength={2000} rows={2} defaultValue={guest?.documentNote ?? ''} />
        </label>
      </fieldset>
      <GuestPhotoFields
        groupId={group.id}
        profile={profile}
        readOnly={readOnly}
        pending={pending}
        onBusyChange={setUploading}
      />
      {error && (
        <p role="alert" className={`${s.error} ${s.wide}`}>
          {error}
        </p>
      )}
      <div className={`${s.actions} ${s.wide} ${s.editorActions}`}>
        {!readOnly && (
          <Button disabled={busy}>{busy ? 'Đang lưu…' : guest ? 'Lưu thông tin khách' : 'Thêm khách'}</Button>
        )}
        {onCancel && (
          <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
            {readOnly ? 'Đóng hồ sơ' : 'Huỷ sửa'}
          </Button>
        )}
        {!readOnly && <span className={s.muted}>Có thể lưu trước để hoàn thiện dần.</span>}
        <a className="text-primary underline" href="https://evisa.gov.vn" target="_blank" rel="noreferrer">
          Cổng e-visa chính thức ↗
        </a>
      </div>
    </form>
  );
}
