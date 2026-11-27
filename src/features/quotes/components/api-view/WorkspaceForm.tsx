import type { FormEvent, ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import styles from './WorkspaceForm.module.css';

export function WorkspaceForm({
  title,
  description,
  pending,
  error,
  close,
  submit,
  children,
  grouped = false,
  submitLabel = 'Lưu thay đổi',
  submitDisabled = false,
  aside,
  asideLabel,
}: {
  title: string;
  description: string;
  pending: boolean;
  error?: Error | null;
  close: () => void;
  submit?: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  grouped?: boolean;
  submitLabel?: string;
  submitDisabled?: boolean;
  /** Cột phụ bên phải (vd. nguồn giá) để đối chiếu trong lúc điền form. */
  aside?: ReactNode;
  asideLabel?: string;
}) {
  const body = (
    <div className={styles.body}>
      <fieldset disabled={pending} className={styles.fields}>
        {children}
      </fieldset>
    </div>
  );
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent
        className={`${styles.dialog} ${grouped ? styles.grouped : ''} ${aside ? styles.withAside : ''}`}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className={styles.header}>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className={styles.form}>
          {aside ? (
            <div className={styles.split}>
              {body}
              <aside className={styles.aside} aria-label={asideLabel}>
                {aside}
              </aside>
            </div>
          ) : (
            body
          )}
          {error && (
            <p role="alert" className={styles.error}>
              {error.message}
            </p>
          )}
          <div className={styles.actions}>
            <Button type="button" variant="outline" disabled={pending} onClick={close}>
              {submit ? 'Huỷ' : 'Đóng'}
            </Button>
            {submit && (
              <Button type="submit" disabled={pending || submitDisabled}>
                {pending ? 'Đang lưu…' : submitLabel}
              </Button>
            )}
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function FormSection({
  title,
  children,
  columns = 2,
}: {
  title: string;
  children: ReactNode;
  columns?: 2 | 3;
}) {
  return (
    <section className={styles.section}>
      <h3>{title}</h3>
      <div className={styles.sectionFields} data-columns={columns}>
        {children}
      </div>
    </section>
  );
}

export function FormField({
  label,
  children,
  wide = false,
}: {
  label: string;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={`${styles.field} ${wide ? styles.wide : ''}`}>
      <span>{label}</span>
      {children}
    </label>
  );
}
