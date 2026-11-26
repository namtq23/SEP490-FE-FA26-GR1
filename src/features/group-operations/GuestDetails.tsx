import { countryLabel } from '@/lib/countries';
import { Button } from '@/components/ui/button';
import { downloadBlob } from '@/lib/xlsx';
import { normalizeProfile } from './guest-profile';
import { evisaSections } from './evisa-fields';
import { GuestImage } from './GuestImage';
import type { Detail, Guest } from './types';
import s from './operations-styles';
export function GuestDetails({
  group,
  guest,
  onClose,
}: {
  group: Detail;
  guest: Guest;
  onClose?: () => void;
}) {
  const p = normalizeProfile(guest.profile);
  return (
    <section className={s.card} aria-label="Xem hồ sơ e-visa">
      <div className={s.toolbar}>
        <h3>Hồ sơ · {guest.fullName}</h3>
        <div className={s.actions}>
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
          {onClose && (
            <Button type="button" variant="outline" onClick={onClose}>
              Đóng hồ sơ
            </Button>
          )}
        </div>
      </div>
      <div className={s.detailLayout}>
        <aside className={s.detailImages}>
          <GuestImage groupId={group.id} documentId={p.passportDocumentId} label="Ảnh hộ chiếu" />
          <GuestImage groupId={group.id} documentId={p.portraitDocumentId} label="Ảnh chân dung" />
        </aside>
        <div className={s.detailInfo}>
          <dl className={s.description}>
            <div>
              <dt>Họ tên</dt>
              <dd>{guest.fullName}</dd>
            </div>
            <div>
              <dt>Quốc tịch</dt>
              <dd>{countryLabel(guest.nationality) || 'Chưa có'}</dd>
            </div>
          </dl>
          {evisaSections.map((section) => (
            <details
              key={section.title}
              className={s.section}
              open={['Thông tin cá nhân', 'Hộ chiếu'].includes(section.title)}
            >
              <summary>{section.title}</summary>
              <dl className={s.description}>
                {section.fields.map((field) => (
                  <div key={field.key}>
                    <dt>{field.label}</dt>
                    <dd>
                      {field.options?.find(([v]) => v === p[field.key])?.[1] ||
                        String(p[field.key]) ||
                        'Chưa có'}
                    </dd>
                  </div>
                ))}
              </dl>
            </details>
          ))}
          {guest.documentNote && (
            <section className={s.section}>
              <h4>Ghi chú hồ sơ</h4>
              <p>{guest.documentNote}</p>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
