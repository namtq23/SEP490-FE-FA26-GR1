import { HttpError } from '@/lib/http-client';
import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { itineraryDrafts, type ItineraryDraft } from '../services/itinerary-drafts';
import { aiErrorMessage } from '../utils/tour-request-ai';
import { conflictList, DRAFT_LABELS as labels, DRAFT_STEPS, opLabel } from '../utils/itinerary-draft';
import s from './TourRequestUi.module.css';
/** Yêu cầu dựng nháp gửi từ nơi khác trên trang (thẻ gợi ý, nút ghép ngày mẫu); nonce đổi mỗi lần bấm. */
export interface DraftTarget {
  baseTourId?: number;
  compose?: boolean;
  nonce: number;
}

/**
 * Panel nháp lịch trình AI duy nhất của trang yêu cầu. Thẻ gợi ý và nút COMPOSE không tự hiện nháp mà gửi
 * `target` lên đây: panel dựng nháp rồi cuộn tới, nên trên trang chỉ có một bản nháp đang xem.
 */
export function ItineraryDraftPanel({
  requestId,
  hasItinerary,
  canWrite,
  baseTourId,
  compose = false,
  listSaved = true,
  target = null,
}: {
  requestId: number;
  hasItinerary: boolean;
  canWrite: boolean;
  baseTourId?: number;
  /** Ghép từ ngày mẫu (COMPOSE): khi không có lịch trình khách và không có chuyến đủ giống. */
  compose?: boolean;
  /** Thẻ gợi ý chỉ cần nút "Xem bản đã chỉnh"; danh sách nháp đã lưu hiện ở panel của trang. */
  listSaved?: boolean;
  target?: DraftTarget | null;
}) {
  const ref = useRef<HTMLElement>(null);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<ItineraryDraft | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [confirmStale, setConfirmStale] = useState(false);
  const navigate = useNavigate();
  const saved = useQuery({
    queryKey: ['itinerary-drafts', requestId],
    queryFn: () => itineraryDrafts.list(requestId),
    retry: false,
    enabled: listSaved,
  });
  const show = (d: ItineraryDraft) => {
    setDraft(d);
    setSelected(d.ops.filter((o) => o.preselected).map((o) => o.opId));
    setConfirmStale(false);
  };
  const create = useMutation({
    mutationFn: (t: { baseTourId?: number; compose?: boolean }) =>
      itineraryDrafts.create(requestId, t.baseTourId, t.compose ?? false),
    onSuccess: (d) => {
      show(d);
      void saved.refetch();
    },
  });
  const open = useMutation({
    mutationFn: (id: number) => itineraryDrafts.get(requestId, id),
    onSuccess: show,
  });
  const apply = useMutation({
    mutationFn: () => itineraryDrafts.apply(requestId, draft!, selected, confirmStale),
    onSuccess: (r) => void navigate('/tours/' + r.tourId),
  });
  const { mutate: build } = create;
  useEffect(() => {
    if (!target) return;
    setDraft(null);
    build({ baseTourId: target.baseTourId, compose: target.compose });
    ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  }, [target, build]);
  const error = create.error ?? open.error ?? apply.error;
  const pending = create.isPending;
  useEffect(() => {
    if (!pending) return;
    setStep(0);
    const timer = setInterval(() => setStep((n) => Math.min(n + 1, DRAFT_STEPS.length - 1)), 6000);
    return () => clearInterval(timer);
  }, [pending]);
  const conflicts = apply.error instanceof HttpError ? conflictList(apply.error.details) : [];
  return (
    <section ref={ref} className={s.panel} aria-label="Nháp lịch trình AI">
      <h2>Nháp lịch trình AI</h2>
      {canWrite && (hasItinerary || baseTourId || compose) && (
        <Button disabled={create.isPending} onClick={() => create.mutate({ baseTourId, compose })}>
          {create.isPending
            ? 'Đang dựng và kiểm tra…'
            : baseTourId
              ? 'Xem bản đã chỉnh'
              : compose
                ? 'Ghép lịch trình từ ngày mẫu'
                : 'Dựng lịch trình bằng AI'}
        </Button>
      )}
      {!hasItinerary && !baseTourId && !compose && !draft && !create.isPending && (
        <p>
          Bấm “Xem bản đã chỉnh” ở một chuyến gợi ý bên dưới để dựng nháp từ lịch trình mẫu, hoặc “Ghép lịch
          trình từ ngày mẫu” khi không có chuyến đủ giống. Nháp sẽ hiện tại đây.
        </p>
      )}
      {compose && (
        <p>
          Chưa có chuyến đủ giống. Trợ lý ghép từng ngày theo thứ tự tỉnh/thành của yêu cầu, tham khảo ngày
          mẫu trong thư viện; dịch vụ chỉ lấy từ bảng giá hiện hành.
        </p>
      )}
      {create.isPending && (
        <ol role="status" aria-label="Các bước dựng lịch trình">
          {DRAFT_STEPS.map((label, i) => (
            <li key={label} aria-current={i === step ? 'step' : undefined}>
              {i < step ? '✓ ' : i === step ? '… ' : ''}
              {label}
            </li>
          ))}
        </ol>
      )}
      {error && <p role="alert">{aiErrorMessage(error)}</p>}
      {conflicts.length > 0 && (
        <ul role="alert" aria-label="Xung đột khi áp dụng">
          {conflicts.map((v: unknown, i: number) => (
            <li key={i}>
              {typeof v === 'object' && v !== null && 'message' in v
                ? String(v.message)
                : 'Dịch vụ đã đổi. Tạo lại bản nháp.'}
            </li>
          ))}
        </ul>
      )}
      {!draft &&
        saved.data?.map((d) => (
          <Button key={d.id} variant="outline" disabled={open.isPending} onClick={() => open.mutate(d.id)}>
            Mở nháp #{d.id}
            {d.stale ? ' · Yêu cầu đã sửa' : ''}
          </Button>
        ))}
      {draft && (
        <>
          <h3>{draft.plan.title}</h3>
          {draft.violations.length > 0 && (
            <Banner
              variant="danger"
              title={`Lỗi phải sửa trước khi tạo lịch trình (${draft.violations.length})`}
              detail={
                <>
                  {draft.violations.map((v, i) => (
                    <span key={i} className="block">
                      • {v.message}
                    </span>
                  ))}
                  <span className="block">
                    Bấm dựng lại nháp, hoặc sửa yêu cầu cho rõ hơn rồi dựng lại. Nếu vẫn còn lỗi, lập chương
                    trình thủ công từ yêu cầu.
                  </span>
                </>
              }
            />
          )}
          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              {draft.plan.days.map((day) => (
                <article key={day.dayNumber} className="mb-4 rounded border p-3">
                  <h4>
                    Ngày {day.dayNumber}: {day.title}
                  </h4>
                  <p>{day.description}</p>
                  <ul>
                    {day.items.map((item, i) => (
                      <li key={i}>
                        {item.name} · {labels[item.source] ?? item.source}
                        {item.meals?.length ? ' · ' + item.meals.join(', ') : ''}
                        {item.note && ' · ' + item.note}
                      </li>
                    ))}
                  </ul>
                  {day.why?.map((why, i) => (
                    <p key={i}>
                      Vì sao: {why.text}{' '}
                      {why.feedbackIds.map((id) => (
                        <span key={id}>[Phản hồi #{id}] </span>
                      ))}
                    </p>
                  ))}
                </article>
              ))}
            </div>
            <aside>
              <h4>Đánh giá: {Math.round(draft.score * 100)}/100</h4>
              {Object.entries(draft.scoreParts).map(([k, v]) => (
                <p key={k}>
                  {labels[k] ?? k}: {Math.round(v * 100)}%
                </p>
              ))}
              {draft.estimate?.error && <p>Chưa ước giá: {draft.estimate.error}</p>}
              {draft.estimate && !draft.estimate.error && (
                <p>
                  Ước tính: {draft.estimate.pricePerPerson ?? 'Chưa có giá'} {draft.estimate.currency}/khách ·{' '}
                  {draft.estimate.missingPriceCount} dòng thiếu giá ·{' '}
                  {draft.estimate.withinBudget === null
                    ? 'Chưa kết luận ngân sách'
                    : draft.estimate.withinBudget
                      ? 'Trong ngân sách'
                      : 'Vượt ngân sách'}
                </p>
              )}
              {draft.warnings?.map((v, i) => (
                <p key={i}>{v.message}</p>
              ))}
              <h4>Giả định cần kiểm tra</h4>
              {draft.plan.assumptions.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
              <h4>Cần hỏi lại khách</h4>
              {draft.plan.openQuestions.map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </aside>
          </div>
          {draft.ops.map((op) => (
            <label key={op.opId} className="my-2 flex gap-2">
              <input
                type="checkbox"
                checked={selected.includes(op.opId)}
                onChange={(e) =>
                  setSelected((ids) =>
                    e.target.checked ? [...ids, op.opId] : ids.filter((id) => id !== op.opId),
                  )
                }
              />
              {opLabel(op)}
            </label>
          ))}
          {draft.stale && (
            <label className="flex gap-2">
              <input
                type="checkbox"
                checked={confirmStale}
                onChange={(e) => setConfirmStale(e.target.checked)}
              />
              Yêu cầu đã sửa. Tôi đã kiểm tra và muốn dùng nháp này.
            </label>
          )}
          {draft.appliedTourId ? (
            <Link to={'/tours/' + draft.appliedTourId}>Mở lịch trình đã tạo</Link>
          ) : (
            canWrite && (
              <Button
                disabled={apply.isPending || draft.violations.length > 0 || (draft.stale && !confirmStale)}
                onClick={() => apply.mutate()}
              >
                Tạo lịch trình từ bản này
              </Button>
            )
          )}
          {!draft.appliedTourId && canWrite && draft.violations.length > 0 && (
            <span className="ml-2 text-sm text-danger">
              Chưa tạo được: còn {draft.violations.length} lỗi phải sửa.
            </span>
          )}
          <Button
            variant="outline"
            onClick={() => {
              setDraft(null);
              apply.reset();
            }}
          >
            Đóng nháp
          </Button>
        </>
      )}
    </section>
  );
}
