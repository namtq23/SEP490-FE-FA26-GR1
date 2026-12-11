import { Check, Pencil, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAreas, useDeleteArea, useRenameArea } from '../../hooks/use-visa-exemptions';
import type { AreaItem } from '../../services/visa-exemptions.api';
import { checkAreaName, normalizeAreaName } from './area-name';

/** Danh sách khu vực để sửa tên nhập nhầm hoặc xoá khu vực thừa (khu vực đang được dùng thì không xoá được). */
export function AreaManagerDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const areas = useAreas();
  const rename = useRenameArea();
  const remove = useDeleteArea();
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [deleting, setDeleting] = useState<AreaItem | null>(null);
  const list = areas.data ?? [];
  const current = editing ? list.find((a) => a.id === editing.id) : undefined;
  const check = editing && current ? checkAreaName(editing.name, current.countryId, list, editing.id) : null;
  const unchanged = !!editing && !!current && normalizeAreaName(editing.name) === current.name;

  const save = () => {
    if (!editing || check?.error || unchanged || !normalizeAreaName(editing.name)) return;
    rename.mutate(
      { id: editing.id, name: normalizeAreaName(editing.name) },
      { onSuccess: () => setEditing(null) },
    );
  };

  return (
    <>
      <Dialog
        open={open}
        onOpenChange={(o) => (!o ? (setEditing(null), onOpenChange(false)) : onOpenChange(true))}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Quản lý khu vực</DialogTitle>
            <DialogDescription>
              Sửa tên khu vực nhập nhầm hoặc xoá khu vực thừa. Khu vực đang có khu vực miễn visa phải xoá dòng
              miễn trước.
            </DialogDescription>
          </DialogHeader>
          <ul className="grid gap-2" aria-label="Danh sách khu vực">
            {list.map((a) => (
              <li key={a.id} className="grid gap-1 rounded-md border border-rule p-2">
                {editing?.id === a.id ? (
                  <>
                    <div className="flex items-center gap-2">
                      <Input
                        aria-label={`Tên khu vực ${a.name}`}
                        value={editing.name}
                        autoFocus
                        onChange={(e) => setEditing({ id: a.id, name: e.target.value })}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') save();
                          if (e.key === 'Escape') setEditing(null);
                        }}
                      />
                      <Button
                        size="sm"
                        aria-label="Lưu tên"
                        disabled={
                          !!check?.error || unchanged || !normalizeAreaName(editing.name) || rename.isPending
                        }
                        onClick={save}
                      >
                        <Check aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label="Huỷ sửa"
                        onClick={() => setEditing(null)}
                      >
                        <X aria-hidden />
                      </Button>
                    </div>
                    {check?.error && (
                      <p role="alert" className="text-caption text-danger">
                        {check.error}
                      </p>
                    )}
                    {!check?.error && check?.warning && (
                      <p className="text-caption text-ink-3">{check.warning}</p>
                    )}
                  </>
                ) : (
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium break-words">{a.name}</p>
                      <p className="text-caption text-ink-3">{a.countryName}</p>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Sửa tên ${a.name}`}
                        onClick={() => setEditing({ id: a.id, name: a.name })}
                      >
                        <Pencil aria-hidden />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Xoá khu vực ${a.name}`}
                        onClick={() => setDeleting(a)}
                      >
                        <Trash2 aria-hidden />
                      </Button>
                    </div>
                  </div>
                )}
              </li>
            ))}
            {!list.length && <li className="p-4 text-center text-ink-3">Chưa có khu vực nào.</li>}
          </ul>
        </DialogContent>
      </Dialog>
      <ConfirmDialog
        open={!!deleting}
        onOpenChange={(o) => !o && setDeleting(null)}
        title={`Xoá khu vực ${deleting?.name ?? ''}?`}
        description="Chỉ xoá được khi chưa có khu vực miễn visa hay địa chỉ nào dùng. Xoá xong không khôi phục được."
        confirmLabel="Xoá khu vực"
        destructive
        pending={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => setDeleting(null) })}
      />
    </>
  );
}
