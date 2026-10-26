import { Link } from 'react-router';
import { PRINT_LANGUAGES } from '../../utils/print-labels';
import styles from './PrintLinks.module.css';

/** Hai nhóm tách biệt như Figma: Xem bản in và lựa chọn VI / EN / 中文. */
export function PrintLinks({ quoteId }: { quoteId: string }) {
  return (
    <div className={styles.root} role="group" aria-label="Xem bản in">
      <Link to={`/quotes/${quoteId}/print`} className={styles.print}>
        Xem bản in
      </Link>
      <div className={styles.languages}>
        {PRINT_LANGUAGES.map((l) => (
          <Link
            key={l.value}
            to={`/quotes/${quoteId}/print?lang=${l.value}`}
            aria-label={`Xem bản in ${l.value === 'vi' ? 'tiếng Việt' : l.value === 'en' ? 'tiếng Anh' : 'tiếng Trung'}`}
          >
            {l.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
