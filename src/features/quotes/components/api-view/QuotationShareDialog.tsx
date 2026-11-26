import { Users } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  useCollaboratorCandidates,
  useQuotationCollaborators,
  useSetQuotationCollaborators,
} from '../../hooks/use-quotation-access';

/**
 * Người tạo cấp quyền cùng sửa cho seller khác. Quyền áp dụng cho cả mã báo giá (mọi phiên bản),
 * không gồm đoàn. Người được cấp làm được mọi thao tác trừ xoá nháp và cấp quyền.
 */
export function QuotationShareButton({ quotationId }: { quotationId: string }) {
  const [open, setOpen] = useState(false);
  const collaborators = useQuotationCollaborators(quotationId);
  const count = collaborators.data?.length ?? 0;
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Users aria-hidden /> Chia sẻ quyền sửa{count ? ` · ${count}` : ''}
      </Button>
      {open && <ShareDialog quotationId={quotationId} onClose={() => setOpen(false)} />}
    </>
  );
}

function ShareDialog({ quotationId, onClose }: { quotationId: string; onClose: () => void }) {
  const current = useQuotationCollaborators(quotationId);
  const candidates = useCollaboratorCandidates();
  const save = useSetQuotationCollaborators(quotationId);
  const [selected, setSelected] = useState<Set<number> | null>(null);
  const [search, setSearch] = useState('');
  const chosen = selected ?? new Set((current.data ?? []).map((c) => c.userId));
  const toggle = (userId: number, on: boolean) => {
    const next = new Set(chosen);
    if (on) next.add(userId);
    else next.delete(userId);
    setSelected(next);
  };
  const term = search.trim().toLocaleLowerCase();
  const rows = (candidates.data ?? []).filter(
    (u) => !term || `${u.fullName} ${u.employeeCode}`.toLocaleLowerCase().includes(term),
  );
  const loading = current.isLoading || candidates.isLoading;
  const error = current.error ?? candidates.error ?? save.error;

  const submit = () =>
    save.mutate([...chosen], {
      onSuccess: (list) => {
        toast.success(list.length ? `Đã cấp quyền cho ${list.length} người` : 'Đã thu hồi quyền cùng sửa');
        onClose();
      },
    });

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Chia sẻ quyền sửa báo giá</DialogTitle>
          <DialogDescription>
            Người được chọn xem và thao tác được trên mọi phiên bản của báo giá này (sửa, gửi, xác nhận, huỷ,
            tạo phiên bản, lập dự toán). Chỉ bạn được xoá nháp và đổi danh sách này. Đoàn khách vẫn do bạn phụ
            trách.
          </DialogDescription>
        </DialogHeader>
        {error && <Banner variant="danger" title="Có lỗi" detail={error.message} />}
        <div className="flex flex-col gap-3">
          <Input
            placeholder="Tìm theo tên hoặc mã nhân viên"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Tìm người được cấp quyền"
          />
          {loading ? (
            <Skeleton className="h-40 w-full" />
          ) : rows.length ? (
            <ul className="flex max-h-72 flex-col gap-2 overflow-y-auto">
              {rows.map((u) => {
                const id = `share-${u.userId}`;
                return (
                  <li key={u.userId} className="flex items-center gap-2">
                    <Checkbox
                      id={id}
                      checked={chosen.has(u.userId)}
                      onCheckedChange={(v) => toggle(u.userId, v === true)}
                    />
                    <Label htmlFor={id} className="font-normal">
                      {u.fullName} <span className="text-ink-3">· {u.employeeCode}</span>
                    </Label>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-sm text-ink-3">Không có nhân viên phù hợp.</p>
          )}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={loading || save.isPending}>
            Lưu ({chosen.size})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
