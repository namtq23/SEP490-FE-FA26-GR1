import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { httpClient } from '@/lib/http-client';
import { prepareGuestPhoto } from './guest-photo';
import { GuestImage } from './GuestImage';
import { Button } from '@/components/ui/button';
import type { EvisaProfile } from './guest-profile';
import s from './operations-styles';
interface Photo {
  id: number;
  name: string;
  mimeType: string;
  size: number;
  kind: string;
}
const slots = [
  ['portraitDocumentId', 'Ảnh chân dung'],
  ['passportDocumentId', 'Ảnh trang thông tin hộ chiếu'],
] as const;
export function GuestPhotoFields({
  groupId,
  profile,
  readOnly,
  pending,
  onBusyChange,
}: {
  groupId: number;
  profile: EvisaProfile;
  readOnly: boolean;
  pending: boolean;
  onBusyChange: (busy: boolean) => void;
}) {
  const { user } = usePermissions();
  const cache = useQueryClient();
  const docs = useQuery({
    queryKey: ['group-operations', String(user?.id), 'documents', groupId],
    queryFn: () => httpClient.get<Photo[]>(`/group-operations/${groupId}/documents`),
  });
  const [ids, setIds] = useState({
    portraitDocumentId: profile.portraitDocumentId,
    passportDocumentId: profile.passportDocumentId,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function upload(key: (typeof slots)[number][0], file: File) {
    setError('');
    setBusy(true);
    onBusyChange(true);
    try {
      const prepared = await prepareGuestPhoto(file, file.name);
      const saved = await httpClient.post<{ id: number }>(`/group-operations/${groupId}/documents`, {
        name: prepared.name,
        kind: 'SUPPLEMENT',
        contentBase64: prepared.contentBase64,
      });
      await cache.invalidateQueries({ queryKey: ['group-operations'] });
      setIds((v) => ({ ...v, [key]: saved.id }));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được ảnh');
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }
  async function paste(key: (typeof slots)[number][0]) {
    try {
      if (!navigator.clipboard?.read) throw new Error('Nhấp vùng dán rồi nhấn Ctrl+V để dán ảnh.');
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const type = item.types.find((t) => ['image/png', 'image/jpeg'].includes(t));
        if (type) {
          const blob = await item.getType(type);
          await upload(key, new File([blob], 'anh-dan.png', { type }));
          return;
        }
      }
      setError('Clipboard chưa có ảnh. Sao chép ảnh trước khi dán.');
    } catch {
      setError('Không đọc được clipboard. Nhấp vùng dán rồi nhấn Ctrl+V, hoặc tải ảnh từ máy.');
    }
  }
  const photos = (docs.data ?? []).filter(
    (d) => d.mimeType === 'image/jpeg' && d.size < 2 * 1024 * 1024 && d.kind !== 'RESULT',
  );
  return (
    <section className={`${s.section} ${s.wide}`} aria-label="Ảnh hồ sơ e-visa">
      <h3>Ảnh hồ sơ của khách</h3>
      <div className={s.form}>
        {slots.map(([key, label]) => (
          <div className={s.photo} key={key}>
            <label>
              {label}
              <select
                name={key}
                aria-label={label}
                disabled={readOnly || pending || busy}
                value={ids[key] ?? ''}
                onChange={(e) => setIds((v) => ({ ...v, [key]: Number(e.target.value) || null }))}
              >
                <option value="">Chưa chọn ảnh</option>
                {photos.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
                {ids[key] && !photos.some((d) => d.id === ids[key]) && (
                  <option value={ids[key]!}>Tệp #{ids[key]} · cần kiểm tra lại</option>
                )}
              </select>
            </label>
            {!readOnly && (
              <label>
                Tải ảnh mới (JPG/PNG)
                <input
                  type="file"
                  aria-label={'Tải mới ' + label.toLowerCase()}
                  accept=".jpg,.jpeg,.png"
                  disabled={pending || busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void upload(key, file);
                  }}
                />
              </label>
            )}
            <GuestImage groupId={groupId} documentId={ids[key]} label={label} />
            {!readOnly && (
              <div
                role="region"
                aria-label={key === 'passportDocumentId' ? 'Dán ảnh hộ chiếu' : 'Dán ảnh chân dung'}
                tabIndex={pending || busy ? -1 : 0}
                className={s.pasteTarget}
                onPaste={(e) => {
                  if (pending || busy) return;
                  const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'));
                  if (files.length) {
                    e.preventDefault();
                    if (files.length !== 1) {
                      setError('Chỉ dán một ảnh vào mỗi ô.');
                      return;
                    }
                    void upload(key, files[0]);
                  }
                }}
              >
                <span>Nhấp vào đây và Ctrl+V để dán ảnh</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending || busy}
                  onClick={() => void paste(key)}
                >
                  Dán ảnh từ clipboard
                </Button>
              </div>
            )}
          </div>
        ))}
      </div>
      {busy && <p role="status">Đang lưu ảnh…</p>}
      {(error || docs.error) && (
        <p role="alert" className={s.error}>
          {error || docs.error?.message}
        </p>
      )}
      {!readOnly && <p className={s.muted}>Hai ảnh riêng. Ảnh được gắn vào khách khi lưu hồ sơ.</p>}
    </section>
  );
}
