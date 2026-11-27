import { useMutation, useQuery } from '@tanstack/react-query';
import { CheckCircle2, Star } from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { formatDate } from '@/lib/format';
import { HttpError } from '@/lib/http-client';
import { publicFeedbackApi, type FeedbackLanguage } from '../services/public-feedback.api';
import {
  detectLanguage,
  emptyDraft,
  hasAnswer,
  sentKey,
  toInput,
  type FeedbackDraft,
} from '../utils/feedback-form';
import { LANGUAGES, STRINGS } from '../utils/feedback-strings';
import s from './PublicFeedbackPage.module.css';

const readSent = (token: string) => {
  try {
    return localStorage.getItem(sentKey(token)) === '1';
  } catch {
    return false;
  }
};
const markSent = (token: string) => {
  try {
    localStorage.setItem(sentKey(token), '1');
  } catch {
    /* chế độ ẩn danh: chỉ không nhớ được, vẫn gửi bình thường */
  }
};

/**
 * Form feedback của chính hệ thống (thay Google Form / 问卷星). Khách quét QR của HDV → mở /f/<token>, không
 * cần đăng nhập; chọn Tiếng Việt / English / 中文, chấm sao từng tiêu chí, điểm giới thiệu 0–10 và nhận xét.
 */
export function PublicFeedbackPage() {
  const { token = '' } = useParams();
  const [lang, setLang] = useState<FeedbackLanguage>(() => detectLanguage(navigator.languages ?? []));
  const [draft, setDraft] = useState<FeedbackDraft>(emptyDraft);
  const [sent, setSent] = useState(() => readSent(token));
  const [tried, setTried] = useState(false);
  const t = STRINGS[lang];
  const form = useQuery({
    queryKey: ['public-feedback', token],
    queryFn: () => publicFeedbackApi.form(token),
    retry: false,
  });
  const submit = useMutation({
    mutationFn: () => publicFeedbackApi.submit(token, toInput(draft, lang)),
    onSuccess: () => {
      markSent(token);
      setSent(true);
      setDraft(emptyDraft());
      setTried(false);
      window.scrollTo({ top: 0 });
    },
  });
  const set = (patch: Partial<FeedbackDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const label = (q: { label: Record<FeedbackLanguage, string> }) => q.label[lang];
  const ratings = form.data?.questions.filter((q) => q.kind === 'rating') ?? [];
  const missing = tried && !hasAnswer(draft);

  let body: React.ReactNode;
  if (form.isPending) body = <p className={s.muted}>{t.loading}</p>;
  else if (form.error)
    body = (
      <Notice
        title={t.notFoundTitle}
        text={form.error instanceof HttpError && form.error.status >= 500 ? t.error : t.notFoundBody}
      />
    );
  else if (!form.data.open) body = <Notice title={t.closedTitle} text={t.closedBody} />;
  else if (sent)
    body = (
      <div className={s.notice}>
        <CheckCircle2 className={s.okIcon} aria-hidden />
        <h2>{t.thanksTitle}</h2>
        <p className={s.muted}>{t.thanksBody}</p>
        <Button variant="outline" onClick={() => setSent(false)}>
          {t.another}
        </Button>
      </div>
    );
  else
    body = (
      <form
        className={s.form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          setTried(true);
          if (hasAnswer(draft)) submit.mutate();
        }}
      >
        <section className={s.section} aria-labelledby="fb-ratings">
          <h2 id="fb-ratings">{t.ratingsTitle}</h2>
          <p className={s.muted}>{t.ratingHint}</p>
          {ratings.map((q) => (
            <div key={q.code} className={s.ratingRow} role="radiogroup" aria-label={label(q)}>
              <span className={s.ratingLabel}>{label(q)}</span>
              <span className={s.stars}>
                {[1, 2, 3, 4, 5].map((n) => {
                  const value = draft.ratings[q.code] ?? 0;
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={value === n}
                      aria-label={t.star(n)}
                      className={s.star}
                      data-on={n <= value || undefined}
                      onClick={() =>
                        set({
                          ratings:
                            value === n
                              ? Object.fromEntries(
                                  Object.entries(draft.ratings).filter(([c]) => c !== q.code),
                                )
                              : { ...draft.ratings, [q.code]: n },
                        })
                      }
                    >
                      <Star aria-hidden />
                    </button>
                  );
                })}
              </span>
            </div>
          ))}
        </section>

        <section className={s.section} aria-labelledby="fb-recommend">
          <h2 id="fb-recommend">{t.recommendTitle}</h2>
          <div className={s.scale} role="radiogroup" aria-labelledby="fb-recommend">
            {Array.from({ length: 11 }, (_, n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={draft.recommend === n}
                className={s.scaleItem}
                onClick={() => set({ recommend: draft.recommend === n ? null : n })}
              >
                {n}
              </button>
            ))}
          </div>
          <div className={s.scaleEnds} aria-hidden>
            <span>{t.recommendLow}</span>
            <span>{t.recommendHigh}</span>
          </div>
        </section>

        <section className={s.section}>
          <label className={s.field}>
            <span>{t.best}</span>
            <Textarea
              rows={3}
              maxLength={2000}
              value={draft.best}
              onChange={(e) => set({ best: e.target.value })}
            />
          </label>
          <label className={s.field}>
            <span>{t.improve}</span>
            <Textarea
              rows={3}
              maxLength={2000}
              value={draft.improve}
              onChange={(e) => set({ improve: e.target.value })}
            />
          </label>
        </section>

        <section className={s.section} aria-labelledby="fb-about">
          <h2 id="fb-about">{t.aboutYou}</h2>
          <div className={s.pair}>
            <label className={s.field}>
              <span>{t.name}</span>
              <Input maxLength={200} value={draft.name} onChange={(e) => set({ name: e.target.value })} />
            </label>
            <label className={s.field}>
              <span>{t.nationality}</span>
              <Input
                maxLength={100}
                value={draft.nationality}
                onChange={(e) => set({ nationality: e.target.value })}
              />
            </label>
          </div>
          <label className={s.check}>
            <Checkbox checked={draft.consent} onCheckedChange={(v) => set({ consent: v === true })} />
            <span>{t.consent}</span>
          </label>
          {/* Ô bẫy bot: ẩn với người dùng và trình đọc màn hình. */}
          <input
            className={s.trap}
            tabIndex={-1}
            autoComplete="off"
            aria-hidden
            name="website"
            value={draft.website}
            onChange={(e) => set({ website: e.target.value })}
          />
        </section>

        {missing && (
          <p role="alert" className={s.error}>
            {t.needAnswer}
          </p>
        )}
        {submit.error && (
          <p role="alert" className={s.error}>
            {submit.error instanceof HttpError && submit.error.status === 422
              ? submit.error.message
              : t.error}
          </p>
        )}
        <Button type="submit" size="lg" className={s.submit} disabled={submit.isPending}>
          {submit.isPending ? t.sending : t.submit}
        </Button>
      </form>
    );

  return (
    <div className={s.page} lang={lang === 'zh' ? 'zh-Hans' : lang}>
      <main className={s.card}>
        <header className={s.head}>
          <div className={s.brandRow}>
            <span className={s.brand}>BBK Travel</span>
            <div className={s.langs} role="group" aria-label="Language">
              {LANGUAGES.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  aria-pressed={lang === l.value}
                  onClick={() => setLang(l.value)}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>
          <h1>{t.title}</h1>
          {form.data && (
            <p className={s.tour}>
              <strong>{form.data.tourName}</strong>
              <span>
                {formatDate(form.data.startDate)} – {formatDate(form.data.endDate)}
              </span>
            </p>
          )}
          {form.data?.open && !sent && <p className={s.muted}>{t.intro}</p>}
        </header>
        {body}
      </main>
    </div>
  );
}

function Notice({ title, text }: { title: string; text: string }) {
  return (
    <div className={s.notice}>
      <h2>{title}</h2>
      <p className={s.muted}>{text}</p>
    </div>
  );
}
