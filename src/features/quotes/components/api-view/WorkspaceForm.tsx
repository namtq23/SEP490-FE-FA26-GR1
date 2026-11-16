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
}: {
  title: string;
  description: string;
  pending: boolean;
  error?: Error | null;
  close: () => void;
  submit: (event: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
  grouped?: boolean;
}) {
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !pending) close();
      }}
    >
      <DialogContent
        className={`${styles.dialog} ${grouped ? styles.grouped : ''}`}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <DialogHeader className={styles.header}>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className={styles.form}>
          <div className={styles.body}>
            <fieldset disabled={pending} className={styles.fields}>
              {children}
            </fieldset>
          </div>
          {error && (
            <p role="alert" className={styles.error}>
              {error.message}
            </p>
          )}
          <div className={styles.actions}>
            <Button type="button" variant="outline" disabled={pending} onClick={close}>
              Huỷ
            </Button>
            <Button type="submit" disabled={pending}>
              {pending ? 'Đang lưu…' : 'Lưu thay đổi'}
            </Button>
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
