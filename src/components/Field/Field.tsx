import type { ReactNode, InputHTMLAttributes } from 'react';
import styles from './Field.module.css';

export interface FieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  label?: string;
  error?: string;
  hint?: string;
  required?: boolean;
  onChange?: (value: string) => void;
  children?: ReactNode;
}

export function Field({
  label,
  error,
  hint,
  required,
  value,
  onChange,
  className,
  children,
  ...inputProps
}: FieldProps) {
  return (
    <div className={`${styles.field} ${className ?? ''}`}>
      {label && (
        <label className={styles.label}>
          {label}
          {required && <span className={styles.required}>*</span>}
        </label>
      )}

      {children ? (
        children
      ) : (
        <input
          className={`${styles.input} ${error ? styles.hasError : ''}`}
          value={value}
          onChange={(e) => onChange?.(e.target.value)}
          {...inputProps}
        />
      )}

      {hint && !error && <span className={styles.hint}>{hint}</span>}
      {error && <span className={styles.errorText}>{error}</span>}
    </div>
  );
}
