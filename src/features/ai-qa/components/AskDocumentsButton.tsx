import { MessageSquareText } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { USE_MOCK } from '@/lib/config';
import { usePermissions } from '@/features/auth/hooks/use-permissions';
import type { AskScope } from '../services/ai-qa.types';
import { AskDocumentsSheet, type ScopeChip } from './AskDocumentsSheet';

export interface AskDocumentsButtonProps {
  scope: AskScope;
  chips: ScopeChip[];
  size?: 'xs' | 'sm' | 'default';
}

/**
 * Nút mở ngăn "Hỏi tài liệu" (UC-AI-02) ở màn báo giá, hồ sơ NCC, yêu cầu tour. Chỉ hiện khi dùng API thật
 * (không có mock) và người dùng xem được báo giá / bảng giá / Kho giá / NCC — khớp quyền BE của `/ai/ask`.
 * BE tắt AI thì câu hỏi báo "Chức năng AI chưa bật".
 */
export function AskDocumentsButton({ scope, chips, size = 'sm' }: AskDocumentsButtonProps) {
  const { can } = usePermissions();
  const [open, setOpen] = useState(false);
  const allowed =
    can('quotes.view') || can('price_sheets.view') || can('rates.view') || can('suppliers.view');
  if (USE_MOCK || !allowed) return null;
  return (
    <>
      <Button variant="outline" size={size} onClick={() => setOpen(true)}>
        <MessageSquareText aria-hidden />
        Hỏi tài liệu
      </Button>
      {open && <AskDocumentsSheet open={open} onOpenChange={setOpen} scope={scope} chips={chips} />}
    </>
  );
}
