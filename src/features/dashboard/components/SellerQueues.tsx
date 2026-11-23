import { useSearchParams } from 'react-router';
import { Button } from '@/components/ui/button';
import type { SellerWork } from '../services/dashboard.types';
import { TaskList } from './TaskCard';
import './seller-queues.css';

export function SellerQueues({ queues }: { queues: NonNullable<SellerWork['queues']> }) {
  const [, setParams] = useSearchParams();
  const go = (key: string, page: number) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      if (page === 1) next.delete(key);
      else next.set(key, String(page));
      return next;
    });
  return (
    <div className="seller-quotation-queues flex flex-col gap-section-gap">
      {[
        ...(queues.pendingPrices
          ? [
              {
                key: 'pendingPage',
                id: 'pending-prices',
                title: 'Dịch vụ chờ giá NCC',
                description:
                  'Các dòng chưa có giá nguồn hoặc thiếu tỷ giá. Giá bằng 0 đã xác nhận vẫn được xem là có giá.',
                queue: queues.pendingPrices,
              },
            ]
          : []),
        ...(queues.ruleAlerts
          ? [
              {
                key: 'rulePage',
                id: 'rule-alerts',
                title: 'Báo giá cần kiểm tra quy tắc',
                description:
                  'Giá không còn khớp, lệch quy tắc hiện tại hoặc có cảnh báo về lãi gộp và markup.',
                queue: queues.ruleAlerts,
              },
            ]
          : []),
        {
          key: 'waitingPage',
          id: 'waiting-quotes',
          title: 'Chờ khách phản hồi',
          description: 'Ưu tiên hạn báo giá gần nhất. Thời gian chờ phản hồi tính riêng từ ngày gửi.',
          queue: queues.waiting,
        },
        {
          key: 'draftPage',
          id: 'draft-quotes',
          title: 'Nháp của tôi',
          description: 'Phiên bản nháp mới nhất của từng báo giá, kể cả khi bản cũ đã chốt.',
          queue: queues.drafts,
        },
      ].map(({ key, id, title, description, queue }) => (
        <div key={key} className="flex flex-col gap-3">
          <TaskList
            id={id}
            title={title}
            description={description}
            tasks={queue.tasks}
            total={queue.meta.total}
            emptyText={
              queue.meta.total
                ? 'Trang này không còn mục nào. Quay về trang trước.'
                : 'Không có báo giá trong nhóm này.'
            }
          />
          {(queue.meta.totalPages > 1 || queue.meta.page > 1) && (
            <nav aria-label={`Phân trang ${title}`} className="flex flex-wrap items-center justify-end gap-2">
              {queue.meta.page > queue.meta.totalPages && (
                <Button size="sm" variant="outline" onClick={() => go(key, 1)}>
                  Trang đầu
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={queue.meta.page <= 1}
                onClick={() => go(key, queue.meta.page - 1)}
              >
                Trước
              </Button>
              <span className="text-caption text-ink-3">
                Trang {queue.meta.page}/{Math.max(queue.meta.totalPages, 1)}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={queue.meta.page >= queue.meta.totalPages}
                onClick={() => go(key, queue.meta.page + 1)}
              >
                Sau
              </Button>
            </nav>
          )}
        </div>
      ))}
    </div>
  );
}
