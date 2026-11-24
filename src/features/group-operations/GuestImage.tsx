import { useQuery } from '@tanstack/react-query';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import { httpClient } from '@/lib/http-client';
import { downloadBlob } from '@/lib/xlsx';
import { Button } from '@/components/ui/button';
import s from './operations-styles';
export function GuestImage({
  groupId,
  documentId,
  label,
}: {
  groupId: number;
  documentId: number | null | undefined;
  label: string;
}) {
  const { user } = usePermissions();
  const photo = useQuery({
    queryKey: ['group-guest-image', user?.id, groupId, documentId],
    queryFn: () =>
      httpClient.get<{ name: string; mimeType: string; contentBase64: string }>(
        `/group-operations/${groupId}/documents/${documentId}`,
      ),
    enabled: !!documentId,
    staleTime: 60000,
    gcTime: 60000,
  });
  const valid = photo.data && ['image/jpeg', 'image/png'].includes(photo.data.mimeType);
  return (
    <figure className={s.imageCard}>
      <figcaption>{label}</figcaption>
      {!documentId ? (
        <p className={s.muted}>Chưa có ảnh</p>
      ) : photo.isPending ? (
        <p role="status">Đang tải ảnh…</p>
      ) : photo.error ? (
        <p role="alert" className={s.error}>
          Không tải được ảnh.{' '}
          <button type="button" onClick={() => void photo.refetch()}>
            Thử lại
          </button>
        </p>
      ) : valid ? (
        <>
          <a
            href={`data:${photo.data.mimeType};base64,${photo.data.contentBase64}`}
            download={photo.data.name}
          >
            <img
              className={s.guestImage}
              src={`data:${photo.data.mimeType};base64,${photo.data.contentBase64}`}
              alt={label}
            />
          </a>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const d = photo.data!;
              downloadBlob(
                new Blob([Uint8Array.from(atob(d.contentBase64), (c) => c.charCodeAt(0))], {
                  type: d.mimeType,
                }),
                d.name,
              );
            }}
          >
            Tải ảnh
          </Button>
        </>
      ) : (
        <p role="alert">Tệp đã chọn không phải ảnh JPG/PNG.</p>
      )}
    </figure>
  );
}
