import { Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { EmptyState } from '@/components/common/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useSaveContacts } from '../../hooks/use-suppliers';
import type { Supplier, SupplierContact } from '../../services/supplier.types';
import { orderContacts } from '../../utils/profile-views';
import { ContactChannels } from '../profile/ContactChannels';

interface ContactsTabProps {
  supplier: Supplier;
  canEdit: boolean;
  onEdit: (contact?: SupplierContact) => void;
}

function Channel({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="flex gap-2 text-table">
      <dt className="w-16 shrink-0 text-ink-3">{label}</dt>
      <dd className="min-w-0 break-words text-ink">{value}</dd>
    </div>
  );
}

/** Tab Liên hệ: điện thoại, email, Zalo, WeChat; thêm / sửa / xoá; liên hệ chính lên đầu. */
export function ContactsTab({ supplier, canEdit, onEdit }: ContactsTabProps) {
  const save = useSaveContacts();
  const [removing, setRemoving] = useState<SupplierContact | null>(null);
  const contacts = orderContacts(supplier.contacts);
  const remove = () => {
    if (!removing) return;
    const rest = supplier.contacts.filter((c) => c.id !== removing.id).map(({ id: _id, ...c }) => c);
    if (removing.isPrimary && rest[0]) rest[0] = { ...rest[0], isPrimary: true };
    save.mutate({ supplierId: supplier.id, contacts: rest }, { onSuccess: () => setRemoving(null) });
  };

  return (
    <section aria-labelledby="contacts-title" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="contacts-title" className="font-serif text-section text-ink">
            Liên hệ
          </h2>
          <p className="text-caption text-ink-3">{contacts.length} người · mỗi liên hệ cần ít nhất 1 kênh</p>
        </div>
        {canEdit && (
          <Button onClick={() => onEdit()}>
            <Plus aria-hidden />
            Thêm liên hệ
          </Button>
        )}
      </div>
      {contacts.length ? (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {contacts.map((c) => (
            <li
              key={c.id}
              className="flex flex-col gap-2 rounded-xl border border-rule bg-sheet p-4 shadow-card"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-body font-semibold text-ink">{c.name}</p>
                  {c.title && <p className="text-caption text-ink-3">{c.title}</p>}
                </div>
                {c.isPrimary && (
                  <Badge variant="info">
                    <Star aria-hidden />
                    Liên hệ chính
                  </Badge>
                )}
              </div>
              <dl className="flex flex-col gap-1">
                <Channel label="Điện thoại" value={c.phone} />
                <Channel label="Email" value={c.email} />
                <Channel label="Zalo" value={c.zalo} />
                <Channel label="WeChat" value={c.wechat} />
              </dl>
              <ContactChannels contact={c} />
              {canEdit && (
                <div className="mt-auto flex gap-2 border-t border-rule pt-2">
                  <Button variant="ghost" size="sm" onClick={() => onEdit(c)}>
                    Sửa
                  </Button>
                  <Button variant="ghost" size="sm" onClick={() => setRemoving(c)}>
                    Xoá
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState
          title="Chưa có liên hệ"
          description="Thêm người phụ trách để Sale và Nhân viên giá liên lạc nhanh."
          action={canEdit && <Button onClick={() => onEdit()}>Thêm liên hệ</Button>}
        />
      )}
      <ConfirmDialog
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={`Xoá liên hệ ${removing?.name ?? ''}?`}
        description={`Liên hệ bị xoá khỏi hồ sơ ${supplier.name}.${removing?.isPrimary ? ' Người kế tiếp sẽ thành liên hệ chính.' : ''}`}
        cancelLabel="Giữ lại"
        confirmLabel="Xoá liên hệ"
        destructive
        pending={save.isPending}
        onConfirm={remove}
      />
    </section>
  );
}
