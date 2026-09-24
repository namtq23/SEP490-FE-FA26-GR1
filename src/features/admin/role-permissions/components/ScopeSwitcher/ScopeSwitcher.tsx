import styles from './ScopeSwitcher.module.css';

export type PermissionScope = 'role' | 'user';

const OPTIONS: { value: PermissionScope; label: string }[] = [
  { value: 'role', label: 'Theo vai trò' },
  { value: 'user', label: 'Theo người dùng' },
];

interface Props {
  value: PermissionScope;
  onChange: (value: PermissionScope) => void;
}

export function ScopeSwitcher({ value, onChange }: Props) {
  return <div className={styles.switcher} role="tablist" aria-label="Phạm vi phân quyền">
    {OPTIONS.map((option) => <button
      key={option.value}
      type="button"
      role="tab"
      aria-selected={value === option.value}
      className={`${styles.option} ${value === option.value ? styles.active : ''}`}
      onClick={() => onChange(option.value)}
    >{option.label}</button>)}
  </div>;
}
