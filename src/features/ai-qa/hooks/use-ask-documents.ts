import { useCallback, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { toast } from 'sonner';
import { aiQaService } from '../services/ai-qa.api';
import type { AskCitation, AskResult, AskScope, Rating } from '../services/ai-qa.types';
import { fileUrl, openAction } from '../utils/answer';

export interface AskTurn {
  key: string;
  question: string;
  status: 'pending' | 'done' | 'error';
  result?: AskResult;
  error?: string;
  rating?: Rating | null;
}

const errorText = (err: unknown) => (err instanceof Error ? err.message : 'Chưa hỏi được — thử lại');

/**
 * Một phiên "Hỏi tài liệu": câu hỏi đầu tạo hội thoại, các câu sau gửi kèm `conversationId` để BE hiểu
 * "nó / khách sạn đó". Đổi phạm vi (`reset`) thì bắt đầu hội thoại mới.
 */
export function useAskDocuments(scope: AskScope | null) {
  const navigate = useNavigate();
  const [turns, setTurns] = useState<AskTurn[]>([]);
  const [conversationId, setConversationId] = useState<number | null>(null);
  const patch = (key: string, next: Partial<AskTurn>) =>
    setTurns((all) => all.map((t) => (t.key === key ? { ...t, ...next } : t)));

  const ask = useMutation({
    mutationFn: (v: { key: string; question: string; conversationId: number | null }) =>
      aiQaService.ask({ question: v.question, conversationId: v.conversationId, scope }),
    onSuccess: (result, v) => {
      setConversationId(result.conversationId);
      patch(v.key, { status: 'done', result });
    },
    onError: (err, v) => patch(v.key, { status: 'error', error: errorText(err) }),
  });

  const send = useCallback(
    (raw: string) => {
      const question = raw.trim();
      if (question.length < 3 || ask.isPending) return false;
      const key = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setTurns((all) => [...all, { key, question, status: 'pending' }]);
      ask.mutate({ key, question, conversationId });
      return true;
    },
    [ask, conversationId],
  );

  const retry = (turn: AskTurn) => {
    patch(turn.key, { status: 'pending', error: undefined });
    ask.mutate({ key: turn.key, question: turn.question, conversationId });
  };

  const rate = useMutation({
    mutationFn: (v: { key: string; messageId: number; rating: Rating; comment?: string }) =>
      aiQaService.rate(v.messageId, { rating: v.rating, comment: v.comment || null }),
    onSuccess: (_r, v) => {
      patch(v.key, { rating: v.rating });
      toast.success(
        v.rating === 1 ? 'Cảm ơn, đã ghi nhận 👍' : 'Đã ghi nhận góp ý — dùng để cải thiện câu trả lời',
      );
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const open = useMutation({
    mutationFn: async (c: AskCitation) => {
      const action = openAction(c);
      if (action.kind === 'route') return { path: action.path, url: null };
      const src = await aiQaService.openSource(action.sourceType, action.sourceId, action.page);
      return { path: src.path, url: src.url ? fileUrl(src.url, src.page ?? action.page, src.mime) : null };
    },
    onSuccess: ({ path, url }) => {
      if (url) window.open(url, '_blank', 'noopener,noreferrer');
      else navigate(path);
    },
    onError: (err) => toast.error(errorText(err)),
  });

  const reset = useCallback(() => {
    setTurns([]);
    setConversationId(null);
  }, []);

  return { turns, send, retry, rate, open, reset, pending: ask.isPending };
}
