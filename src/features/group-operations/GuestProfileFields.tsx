import type { Detail, Guest } from './types';
import { normalizeProfile } from './guest-profile';
import { evisaSections } from './evisa-fields';
import s from './operations-styles';
export function GuestProfileFields({
  profile,
  group,
  useGroupDates = true,
}: {
  profile?: Guest['profile'];
  group: Detail;
  useGroupDates?: boolean;
}) {
  const p = normalizeProfile(profile);
  if (useGroupDates) {
    p.entryDate ||= group.startDate;
    p.exitDate ||= group.endDate;
    p.visaValidFrom ||= group.startDate;
    p.visaValidUntil ||= group.endDate;
  }
  return (
    <>
      {evisaSections.map((section) => (
        <details className={`${s.section} ${s.wide}`} key={section.title} open={section.open}>
          <summary>{section.title}</summary>
          <div className={s.form}>
            {section.fields.map((field) => (
              <label key={field.key} className={field.type === 'textarea' ? s.wide : undefined}>
                {field.label}
                {field.options ? (
                  <select name={field.key} defaultValue={String(p[field.key])}>
                    <option value="">Chưa có thông tin</option>
                    {field.options.map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                ) : field.type === 'textarea' ? (
                  <textarea name={field.key} maxLength={2000} rows={2} defaultValue={String(p[field.key])} />
                ) : (
                  <input
                    name={field.key}
                    type={field.type ?? 'text'}
                    defaultValue={String(p[field.key])}
                    maxLength={250}
                    min={field.type === 'number' ? 0 : undefined}
                    step={field.type === 'number' ? '0.01' : undefined}
                  />
                )}
              </label>
            ))}
          </div>
        </details>
      ))}
    </>
  );
}
