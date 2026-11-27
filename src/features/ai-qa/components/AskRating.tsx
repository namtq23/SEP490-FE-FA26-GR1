import { ThumbsDown, ThumbsUp } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import type { Rating } from '../services/ai-qa.types';

export interface AskRatingProps {
  rating: Rating | null;
  pending: boolean;
  onRate: (rating: Rating, comment?: string) => void;
}

/** 👍 gửi ngay; 👎 mở ô góp ý (≤ 500 ký tự, không bắt buộc). Câu bị 👎 được bổ sung vào bộ đánh giá. */
export function AskRating({ rating, pending, onRate }: AskRatingProps) {
  const [commenting, setCommenting] = useState(false);
  const [comment, setComment] = useState('');
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <span className="mr-1 text-caption text-ink-3">Câu trả lời có đúng không?</span>
        <Button
          variant={rating === 1 ? 'secondary' : 'ghost'}
          size="sm"
          className="h-7 px-2"
          aria-label="Đúng"
          aria-pressed={rating === 1}
          disabled={pending}
          onClick={() => onRate(1)}
        >
          <ThumbsUp aria-hidden />
        </Button>
        <Button
          variant={rating === -1 ? 'secondary' : 'ghost'}
          size="sm"
          className="h-7 px-2"
          aria-label="Chưa đúng"
          aria-pressed={rating === -1}
          disabled={pending}
          onClick={() => setCommenting((v) => !v)}
        >
          <ThumbsDown aria-hidden />
        </Button>
      </div>
      {commenting && (
        <div className="flex flex-col gap-2">
          <Textarea
            value={comment}
            maxLength={500}
            rows={2}
            placeholder="Sai ở đâu? vd: điều khoản nằm ở phụ lục 2, trang 3 (không bắt buộc)"
            onChange={(e) => setComment(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setCommenting(false)}>
              Huỷ
            </Button>
            <Button
              size="sm"
              disabled={pending}
              onClick={() => {
                onRate(-1, comment.trim());
                setCommenting(false);
              }}
            >
              Gửi 👎
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
