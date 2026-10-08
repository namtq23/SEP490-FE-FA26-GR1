import { Lock } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useBlocker } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { PageHeader } from '@/components/common/PageHeader';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import type { PermissionMatrix } from '@/lib/permission-matrix';
import { AdminTabs } from '../components/AdminTabs';
import { PermissionMatrixTable } from '../components/roles/PermissionMatrixTable';
import { usePermissionMatrix, useSavePermissionChanges } from '../hooks/use-admin';
import { describeChange, matrixChanges } from '../utils/permission-draft';

/** S27 — Quản trị › Vai trò & quyền: ma trận khu vực × vai trò; lưu → can() đổi ngay ở menu, route, nút. */
export function RolesPermissionsPage() {
  const matrix = usePermissionMatrix();
  const save = useSavePermissionChanges();
  const [draft, setDraft] = useState<PermissionMatrix | null>(null);
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (matrix.data && !draft) setDraft(structuredClone(matrix.data));
  }, [matrix.data, draft]);

  const changes = useMemo(
    () => (matrix.data && draft ? matrixChanges(matrix.data, draft) : []),
    [matrix.data, draft],
  );
  const blocker = useBlocker(changes.length > 0 && !save.isPending);
  const reset = () => matrix.data && setDraft(structuredClone(matrix.data));

  const actions = (
    <>
      <Button variant="outline" onClick={reset} disabled={!changes.length}>
        Huỷ thay đổi
      </Button>
      <Button
        onClick={() => setConfirm(true)}
        disabled={!changes.length}
        aria-label={changes.length ? `Lưu ${changes.length} thay đổi` : 'Lưu thay đổi'}
      >
        Lưu thay đổi
        {changes.length > 0 && (
          <span className="ml-1 rounded-sm bg-on-primary px-1.5 font-mono text-mono text-primary-ink">
            {changes.length}
          </span>
        )}
      </Button>
    </>
  );

  return (
    <div className="flex flex-col gap-section-gap">
      <PageHeader
        title="Quản trị"
        description="Vai trò & quyền · đổi quyền có hiệu lực ngay ở phiên của người bị đổi (menu, nút, route)"
        actions={actions}
      />
      <AdminTabs />
      {matrix.error ? (
        <Banner
          variant="danger"
          title="Chưa tải được ma trận phân quyền"
          detail={matrix.error.message}
          action={
            <Button variant="outline" size="sm" onClick={() => void matrix.refetch()}>
              Thử lại
            </Button>
          }
        />
      ) : !matrix.data || !draft ? (
        <Skeleton className="h-[560px] w-full" aria-label="Đang tải ma trận phân quyền" />
      ) : (
        <PermissionMatrixTable
          saved={matrix.data}
          draft={draft}
          onChange={(role, area, level) =>
            setDraft((d) => (d ? { ...d, [role]: { ...d[role], [area]: level } } : d))
          }
        />
      )}
      <p className="rounded-md border border-rule bg-sheet px-4 py-3 text-caption text-ink-2">
        <span className="font-mono text-ink">F</span> = Toàn quyền ·{' '}
        <span className="font-mono text-ink">E</span> = Tạo/sửa trong bộ phận ·{' '}
        <span className="font-mono text-ink">A</span> = Duyệt · <span className="font-mono text-ink">R</span>{' '}
        = Chỉ xem · <span className="font-mono text-ink">—</span> = Không thấy ·{' '}
        <span className="rounded-sm border border-gold bg-gold-wash px-1 text-gold-ink">ô vàng</span> = Đã
        đổi, chưa lưu · <Lock aria-hidden className="inline size-3.5" /> ô khoá = Không đổi được
      </p>
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        title={`Lưu ${changes.length} thay đổi quyền?`}
        description="Người thuộc vai trò bị đổi thấy menu và nút mới ngay. Mỗi ô đổi được ghi vào Nhật ký."
        confirmLabel="Lưu thay đổi"
        pending={save.isPending}
        onConfirm={() =>
          save.mutate(changes, {
            onSuccess: (saved) => {
              setDraft(structuredClone(saved));
              setConfirm(false);
            },
          })
        }
      >
        {matrix.data && (
          <ul className="grid gap-1 rounded-md border border-rule bg-sheet-2 p-3 text-table text-ink">
            {changes.map((c) => (
              <li key={`${c.role}:${c.area}`}>{describeChange(matrix.data, c)}</li>
            ))}
          </ul>
        )}
      </ConfirmDialog>
      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title="Bỏ thay đổi chưa lưu?"
        description={`${changes.length} ô quyền đã đổi nhưng chưa lưu.`}
        cancelLabel="Ở lại"
        confirmLabel="Bỏ thay đổi"
        destructive
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  );
}
