import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import s from './TourUi.module.css';

export function TourPage({ children }: { children: ReactNode }) {
  return <div className={s.page}>{children}</div>;
}
export function TourHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className={s.heading}>
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      <div className={s.actions}>{actions}</div>
    </header>
  );
}
export function TourPanel({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className={s.panel}>
      {title && <h2>{title}</h2>}
      {children}
    </section>
  );
}
export function TourField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={s.field}>
      <span>{label}</span>
      {children}
    </label>
  );
}
export function TourNotice({ children }: { children: ReactNode }) {
  return <p className={s.notice}>{children}</p>;
}
export function TourError({ error, retry }: { error: Error | null; retry?: () => void }) {
  if (!error) return null;
  return (
    <div role="alert" className={s.error}>
      <span>{error.message || 'Chưa tải được tour.'}</span>
      {retry && (
        <Button variant="outline" onClick={retry}>
          Thử lại
        </Button>
      )}
    </div>
  );
}
