import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ClipboardPaste, Upload } from 'lucide-react';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { httpClient } from '@/lib/http-client';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { prepareGuestPhoto } from './guest-photo';
import { GuestImage } from './GuestImage';
import { selectClass } from './evisa-input-styles';
interface Photo {
  id: number;
  name: string;
  mimeType: string;
  size: number;
  kind: string;
}
export type PhotoSlot = 'portraitDocumentId' | 'passportDocumentId';

/**
 * Một ô ảnh hồ sơ e-visa (chân dung hoặc trang hộ chiếu): chọn ảnh đã tải của đoàn, tải ảnh mới hoặc dán
 * từ clipboard. Ảnh tải lên được lưu vào tài liệu đoàn ngay; gắn vào khách khi lưu hồ sơ.
 */
export function GuestPhotoSlot({
  id,
  slot,
  groupId,
  value,
  onChange,
  disabled,
  invalid,
  describedBy,
  onBusyChange,
}: {
  id: string;
  slot: PhotoSlot;
  groupId: number;
  value: number | null;
  onChange: (documentId: number | null) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onBusyChange: (busy: boolean) => void;
}) {
  const { user } = usePermissions();
  const cache = useQueryClient();
  const docs = useQuery({
    queryKey: ['group-operations', String(user?.id), 'documents', groupId],
    queryFn: () => httpClient.get<Photo[]>(`/group-operations/${groupId}/documents`),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const label = slot === 'passportDocumentId' ? 'ảnh hộ chiếu' : 'ảnh chân dung';
  async function upload(file: File) {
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
      onChange(saved.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được ảnh');
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }
  async function pasteFromClipboard() {
    try {
      if (!navigator.clipboard?.read) throw new Error('unsupported');
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((t) => ['image/png', 'image/jpeg'].includes(t));
        if (type) {
          await upload(new File([await item.getType(type)], 'anh-dan.png', { type }));
          return;
        }
      }
      setError('Clipboard chưa có ảnh. Sao chép ảnh trước khi dán.');
    } catch {
      setError('Không đọc được clipboard. Nhấp vào ô rồi nhấn Ctrl+V, hoặc tải ảnh từ máy.');
    }
  }
  const photos = (docs.data ?? []).filter(
    (d) => d.mimeType === 'image/jpeg' && d.size < 2 * 1024 * 1024 && d.kind !== 'RESULT',
  );
  const off = disabled || busy;
  return (
    <div
      className={cn(
        'grid gap-2 rounded-lg border border-dashed border-rule-strong p-3',
        invalid && 'border-danger',
      )}
      tabIndex={off ? -1 : 0}
      aria-label={`Dán ${label}: nhấp vào đây rồi Ctrl+V`}
      onPaste={(e) => {
        if (off) return;
        const files = Array.from(e.clipboardData.files).filter((f) => f.type.startsWith('image/'));
        if (!files.length) return;
        e.preventDefault();
        if (files.length !== 1) setError('Chỉ dán một ảnh vào mỗi ô.');
        else void upload(files[0]);
      }}
    >
      <div className="flex flex-wrap items-center gap-2">
        <select
          id={id}
          className={cn(selectClass, 'min-w-0 flex-1')}
          disabled={off}
          aria-invalid={invalid}
          aria-describedby={describedBy}
          value={value ?? ''}
          onChange={(e) => onChange(Number(e.target.value) || null)}
        >
          <option value="">Chưa chọn ảnh</option>
          {photos.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
          {value && !photos.some((d) => d.id === value) && (
            <option value={value}>Tệp #{value} · cần kiểm tra lại</option>
          )}
        </select>
        <Button type="button" size="sm" variant="outline" disabled={off} asChild={!off}>
          {off ? (
            <span>
              <Upload aria-hidden /> Tải ảnh
            </span>
          ) : (
            <label className="cursor-pointer">
              <Upload aria-hidden /> Tải ảnh
              <input
                type="file"
                className="sr-only"
                aria-label={`Tải ${label} mới (JPG/PNG)`}
                accept=".jpg,.jpeg,.png"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (file) void upload(file);
                }}
              />
            </label>
          )}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          disabled={off}
          onClick={() => void pasteFromClipboard()}
        >
          <ClipboardPaste aria-hidden /> Dán
        </Button>
      </div>
      {value ? (
        // Xem trước gọn: đủ để đối chiếu, không đẩy các ô bên dưới ra khỏi màn hình.
        <div className="[&_img]:max-h-52 [&_img]:w-auto [&_img]:object-contain">
          <GuestImage groupId={groupId} documentId={value} label={label} />
        </div>
      ) : (
        <p className="text-caption text-ink-3">
          JPG/PNG, tự nén dưới 2 MB. Có thể nhấp vào khung này rồi Ctrl+V.
        </p>
      )}
      <p className="text-caption text-ink-3">
        Ảnh tải lên được lưu vào <strong>Tài liệu của đoàn</strong> (cơ sở dữ liệu BBK, chỉ người có quyền với
        đoàn xem được) và gắn cho khách khi lưu hồ sơ. Mỗi ảnh chỉ gắn cho một khách.
      </p>
      {busy && (
        <p role="status" className="text-caption text-ink-3">
          Đang lưu ảnh…
        </p>
      )}
      {(error || docs.error) && (
        <p role="alert" className="text-caption text-danger">
          {error || docs.error?.message}
        </p>
      )}
    </div>
  );
}
