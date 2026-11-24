import { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface AddCriterionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: (criterion: { name: string; detail?: string }) => void;
}

export function AddCriterionDialog({ open, onOpenChange, onAdd }: AddCriterionDialogProps) {
  const [name, setName] = useState('');
  const [detail, setDetail] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) return;

    onAdd({
      name: trimmedName,
      detail: detail.trim() || undefined,
    });

    setName('');
    setDetail('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Thêm tiêu chí đánh giá</DialogTitle>
            <DialogDescription>
              Tạo tiêu chí tuỳ chọn linh hoạt để đánh giá cụ thể hơn cho nhà cung cấp này.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4 py-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="crit-name-input" className="text-caption font-semibold text-ink">
                Tên tiêu chí <span className="text-danger">*</span>
              </label>
              <Input
                id="crit-name-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ví dụ: Bãi đỗ xe 45 chỗ, Phục vụ món chay..."
                autoFocus
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="crit-detail-input" className="text-caption font-semibold text-ink">
                Chi tiết cần đánh giá <span className="text-caption text-ink-3">(tuỳ chọn)</span>
              </label>
              <Input
                id="crit-detail-input"
                value={detail}
                onChange={(e) => setDetail(e.target.value)}
                placeholder="Ví dụ: Xe lớn vào có bị kẹt ngõ không, hỗ trợ quay đầu..."
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Huỷ
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              Thêm tiêu chí
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
