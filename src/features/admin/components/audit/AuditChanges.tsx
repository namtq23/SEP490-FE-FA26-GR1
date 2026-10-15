import { ArrowRight } from 'lucide-react';
import { clsx } from 'clsx';
import type { AuditLog } from '../../services/audit.types';
import { displayChanges } from '../../utils/audit-view';

const isCode = (v?: string) => !!v && /^[FEAR—]$/.test(v);

function Value({ value, kind }: { value?: string; kind: 'before' | 'after' }) {
  if (!value) return <span className="text-ink-3">—</span>;
  return (
    <span
      className={clsx(
        'rounded-sm px-1',
        kind === 'before' ? 'bg-danger-wash text-ink-2 line-through' : 'bg-success-wash text-ink',
        isCode(value) && 'font-mono text-mono',
      )}
    >
      {value}
    </span>
  );
}

/** Thay đổi theo trường: "Phụ thu mặc định: 15% → 20%" (cũ gạch ngang nền danger-wash, mới nền success-wash). */
export function AuditChanges({ log }: { log: AuditLog }) {
  const changes = displayChanges(log);
  if (!changes.length) return <span className="text-ink-3">—</span>;
  return (
    <ul className="grid gap-0.5">
      {changes.slice(0, 6).map((c, i) => (
        <li key={`${c.field}-${i}`} className="flex flex-wrap items-center gap-1 text-caption">
          {c.field && <span className="text-ink-3">{c.field}:</span>}
          {c.before !== undefined && (
            <>
              <Value value={c.before} kind="before" />
              <ArrowRight aria-label="thành" className="size-3 text-ink-3" />
            </>
          )}
          <Value value={c.after} kind="after" />
        </li>
      ))}
      {changes.length > 6 && <li className="text-caption text-ink-3">+{changes.length - 6} thay đổi khác</li>}
    </ul>
  );
}
