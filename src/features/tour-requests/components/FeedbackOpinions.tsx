import { useMutation, useQuery } from '@tanstack/react-query';
import { httpClient } from '@/lib/http-client';
import { Button } from '@/components/ui/button';
import { useTourRequestAccess } from '../hooks/use-tour-requests';
interface Opinion {
  id: number;
  aspect: string;
  polarity: number;
  target: { name: string } | null;
  quote: string | null;
  quoteVi: string | null;
  reviewStatus: string;
}
interface Result {
  pending: boolean;
  responses: { feedbackId: number; opinions: Opinion[] }[];
}
export function FeedbackOpinions({ quotationId }: { quotationId: number }) {
  const { canWrite } = useTourRequestAccess();
  const q = useQuery({
    queryKey: ['feedback-opinions', quotationId],
    queryFn: () => httpClient.get<Result>('/quotations/' + quotationId + '/feedback/opinions'),
    retry: false,
  });
  const review = useMutation({
    mutationFn: ({ id, status, aspect }: { id: number; status?: string; aspect?: string }) =>
      httpClient.patch('/feedback-opinions/' + id, { reviewStatus: status, aspect }),
    onSuccess: () => void q.refetch(),
  });
  return (
    <section aria-label="Ý kiến đã tách">
      <h3>Ý kiến đã tách</h3>
      {q.isPending && <p role="status">Đang tải ý kiến…</p>}
      {q.error && <p role="alert">{q.error.message}</p>}
      {q.data?.pending && <p>Đang tách ý kiến từ phản hồi.</p>}
      {q.data?.responses.map((r) => (
        <article key={r.feedbackId}>
          <h4>Phản hồi #{r.feedbackId}</h4>
          {r.opinions.map((o) => (
            <div key={o.id} className="my-2 rounded border p-3">
              <p>
                {o.target?.name ?? 'Chưa xác định dịch vụ'} · {o.aspect} ·{' '}
                {o.polarity < 0 ? 'Chê' : o.polarity > 0 ? 'Khen' : 'Trung lập'}
              </p>
              <blockquote>{o.quoteVi ?? o.quote}</blockquote>
              {canWrite && (
                <label>
                  Khía cạnh{' '}
                  <select
                    aria-label={'Khía cạnh ý kiến ' + o.id}
                    defaultValue={o.aspect}
                    disabled={review.isPending}
                    onChange={(e) => review.mutate({ id: o.id, aspect: e.target.value })}
                  >
                    {[
                      'PACE',
                      'ROUTE',
                      'ATTRACTION',
                      'FOOD_TASTE',
                      'FOOD_DIETARY',
                      'FOOD_QUALITY',
                      'HOTEL_QUALITY',
                      'HOTEL_LOCATION',
                      'TRANSPORT',
                      'SHOPPING',
                      'GUIDE',
                      'VALUE',
                      'SAFETY',
                      'OVERALL',
                      'OTHER',
                    ].map((a) => (
                      <option key={a} value={a}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <p>{o.reviewStatus}</p>
              {canWrite && (
                <>
                  <Button
                    variant="outline"
                    disabled={review.isPending}
                    onClick={() => review.mutate({ id: o.id, status: 'CONFIRMED' })}
                  >
                    Xác nhận
                  </Button>
                  <Button
                    variant="outline"
                    disabled={review.isPending}
                    onClick={() => review.mutate({ id: o.id, status: 'REJECTED' })}
                  >
                    Loại ý kiến
                  </Button>
                </>
              )}
            </div>
          ))}
        </article>
      ))}
      {review.error && <p role="alert">{review.error.message}</p>}
    </section>
  );
}
