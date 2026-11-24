import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { httpClient } from '@/lib/http-client';
import { downloadBlob } from '@/lib/xlsx';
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
      if (!/\.jpe?g$/i.test(file.name) || file.size >= 2 * 1024 * 1024)
        throw new Error('Chọn ảnh JPG/JPEG dưới 2 MB');
      const contentBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(',')[1]);
        reader.onerror = () => reject(new Error('Không đọc được ảnh'));
        reader.readAsDataURL(file);
      });
      const saved = await httpClient.post<{ id: number }>(`/group-operations/${groupId}/documents`, {
        name: file.name,
        kind: 'SUPPLEMENT',
        contentBase64,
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
  async function download(id: number) {
    try {
      const doc = await httpClient.get<Photo & { contentBase64: string }>(
        `/group-operations/${groupId}/documents/${id}`,
      );
      downloadBlob(
        new Blob([Uint8Array.from(atob(doc.contentBase64), (c) => c.charCodeAt(0))], { type: doc.mimeType }),
        doc.name,
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được ảnh');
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
                Tải ảnh mới (JPG/JPEG, dưới 2 MB)
                <input
                  type="file"
                  aria-label={'Tải mới ' + label.toLowerCase()}
                  accept=".jpg,.jpeg"
                  disabled={pending || busy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file) void upload(key, file);
                  }}
                />
              </label>
            )}
            {!!ids[key] && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy}
                onClick={() => void download(ids[key]!)}
              >
                Tải ảnh đã chọn
              </Button>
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
