# Template — Page (màn hình) + Modal (popup)

## `pages/EntityListPage/EntityListPage.tsx`
```tsx
import { useState } from 'react';
import { Button, DataTable, Badge } from '@/components';
import { useEntities } from '../../hooks/useEntities';
import { EntityFormModal } from '../../components/EntityFormModal';
import styles from './EntityListPage.module.css';

export function EntityListPage() {
  const [search, setSearch] = useState('');
  const [openForm, setOpenForm] = useState(false);
  const { data, loading, error, reload } = useEntities({ search });

  return (
    <section className={styles.page}>
      <header className={styles.head}>
        <h1>Danh sách</h1>
        <Button onClick={() => setOpenForm(true)}>+ Thêm mới</Button>
      </header>

      <input
        className={styles.search}
        placeholder="Tìm kiếm…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />

      {error && <p className={styles.error}>{error}</p>}

      <DataTable
        loading={loading}
        rows={data?.items ?? []}
        columns={[
          { key: 'name', header: 'Tên' },
          { key: 'status', header: 'Trạng thái', render: (r) => <Badge>{r.status ?? '—'}</Badge> },
        ]}
      />

      {openForm && (
        <EntityFormModal
          onClose={() => setOpenForm(false)}
          onSaved={() => { setOpenForm(false); reload(); }}
        />
      )}
    </section>
  );
}
```

## `pages/EntityListPage/EntityListPage.module.css`
```css
.page { display: flex; flex-direction: column; gap: var(--space-4); padding: var(--space-5); }
.head { display: flex; align-items: center; justify-content: space-between; }
.head h1 { font-size: var(--text-xl); color: var(--color-ink); margin: 0; }
.search { padding: var(--space-2) var(--space-3); border: 1px solid var(--color-line); border-radius: var(--radius-sm); max-width: 320px; }
.error { color: var(--color-danger); }
```

## `components/EntityFormModal/EntityFormModal.tsx`
Mỗi popup là 1 component nhỏ, dựng trên primitive `Modal` dùng chung.
```tsx
import { useState } from 'react';
import { Modal, Field, Button } from '@/components';
import { entityService } from '../../services/entity.service';

interface Props { onClose: () => void; onSaved: () => void; }

export function EntityFormModal({ onClose, onSaved }: Props) {
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try { await entityService.create({ name }); onSaved(); }
    finally { setSaving(false); }
  }

  return (
    <Modal title="Thêm mới" onClose={onClose}>
      <Field label="Tên" value={name} onChange={setName} />
      <Modal.Footer>
        <Button variant="ghost" onClick={onClose}>Huỷ</Button>
        <Button onClick={handleSave} disabled={saving}>{saving ? 'Đang lưu…' : 'Lưu'}</Button>
      </Modal.Footer>
    </Modal>
  );
}
```

## Ghi chú
- Component gọi `entityService` (đã qua seam) — không bao giờ gọi `fetch`.
- Mỗi popup 1 file riêng trong `components/` để dễ review & merge.
- `DataTable`, `Modal`, `Field`, `Button`, `Badge` là primitives ở `src/components/` (dựng 1 lần, dùng lại).
