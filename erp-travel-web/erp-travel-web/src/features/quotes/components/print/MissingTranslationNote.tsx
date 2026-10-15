import { ChevronDown, ChevronUp, TriangleAlert } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router';
import { Button } from '@/components/ui/button';
import type { PrintLanguage } from '../../services/quotation.types';
import type { MissingTranslation } from '../../utils/print-translation';

const LANG_NAME: Record<PrintLanguage, string> = { vi: 'tiếng Việt', en: 'EN', zh: '中文' };

/**
 * Ghi chú gold-wash trên bản xem trước (không in): "3 mục chưa có bản 中文 — sẽ in bằng tiếng Việt"
 * + danh sách mục (liên kết tới dịch vụ ở hồ sơ NCC) + "Vẫn in".
 */
export function MissingTranslationNote({
  items,
  lang,
}: {
  items: MissingTranslation[];
  lang: PrintLanguage;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mx-auto mt-4 w-full max-w-[210mm] print:hidden">
      <div className="banner" data-variant="warning" role="status">
        <TriangleAlert aria-hidden className="banner__icon size-4 shrink-0" strokeWidth={1.75} />
        <p className="min-w-0 flex-1 text-body">
          <span className="font-semibold">
            {items.length} mục chưa có bản {LANG_NAME[lang]} — sẽ in bằng tiếng Việt
          </span>
          <span className="text-caption"> · thêm tên dịch ở hồ sơ NCC › Dịch vụ</span>
        </p>
        <Button
          variant="link"
          size="sm"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="missing-list"
        >
          {open ? <ChevronUp aria-hidden /> : <ChevronDown aria-hidden />}{' '}
          {open ? 'Ẩn danh sách' : 'Xem danh sách'}
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          Vẫn in
        </Button>
      </div>
      {open && (
        <ul
          id="missing-list"
          className="mt-2 grid gap-1 rounded-md border border-rule bg-sheet p-3 text-table sm:grid-cols-2"
        >
          {items.map((m) => (
            <li key={m.key} className="min-w-0 truncate">
              {m.supplierId ? (
                <Link
                  to={`/suppliers/${m.supplierId}`}
                  className="text-primary underline-offset-2 hover:underline"
                >
                  {m.label}
                </Link>
              ) : (
                <span className="font-semibold">{m.label}</span>
              )}
              {m.detail && <span className="text-caption text-ink-3"> · {m.detail}</span>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
