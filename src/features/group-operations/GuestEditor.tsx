import { useEffect, useMemo, useRef, useState } from 'react';
import { FormProvider, useForm, useFormContext, useWatch } from 'react-hook-form';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CircleDashed,
  Copy,
  ExternalLink,
  Pencil,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { countryLabel } from '@/lib/countries';
import { cn } from '@/lib/utils';
import { GuestDetails } from './GuestDetails';
import { MrzReader } from './MrzReader';
import { EvisaDatalists, EvisaFieldInput } from './EvisaFieldInput';
import { evisaSteps, stepField, stepOf, type EvisaStepId, type StepFieldKey } from './evisa-fields';
import {
  SHARED_KEYS,
  defaultValues,
  errorList,
  guestResolverFor,
  pathOf,
  requiredProgress,
  sharedDefaults,
  stepStatus,
  valueOf,
  type GuestFormValues,
} from './evisa-form';
import { isFilled } from './evisa-schema';
import { normalizeProfile } from './guest-profile';
import type { Detail, Guest } from './types';

/**
 * Hồ sơ e-visa của một khách, chia bước (stepper dọc + task list): mỗi bước có trạng thái Xong / Thiếu / Lỗi,
 * nhảy bước tự do, lưu được ở mọi bước. Lỗi định dạng chặn lưu và hiện ngay dưới ô; thiếu trường bắt buộc
 * thì vẫn lưu được (hồ sơ hoàn thiện dần), phần thiếu hiện ở tiến độ.
 */
export function GuestEditor({
  group,
  guest,
  pending,
  readOnly = false,
  save,
  onSaved,
  onCancel,
  onDirtyChange,
}: {
  group: Detail;
  guest?: Guest;
  pending: boolean;
  readOnly?: boolean;
  save: (input: object) => Promise<unknown>;
  onSaved: (result: unknown) => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  if (readOnly && guest) return <GuestDetails group={group} guest={guest} onClose={onCancel} />;
  return (
    <EvisaForm
      group={group}
      guest={guest}
      pending={pending}
      save={save}
      onSaved={onSaved}
      onCancel={onCancel}
      onDirtyChange={onDirtyChange}
    />
  );
}

function EvisaForm({
  group,
  guest,
  pending,
  save,
  onSaved,
  onCancel,
  onDirtyChange,
}: {
  group: Detail;
  guest?: Guest;
  pending: boolean;
  save: (input: object) => Promise<unknown>;
  onSaved: (result: unknown) => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
}) {
  const initial = useMemo(() => defaultValues(group, guest), [group, guest]);
  // Khách khác trong đoàn để báo trùng số hộ chiếu / họ tên / ảnh; dùng ref vì danh sách được làm mới định kỳ.
  const others = useRef<Guest[]>([]);
  others.current = group.guests.filter((g) => g.id !== guest?.id);
  const [resolver] = useState(() => guestResolverFor(() => others.current));
  const form = useForm<GuestFormValues>({
    defaultValues: initial,
    resolver,
    mode: 'onTouched',
  });
  const { handleSubmit, setFocus, setValue, getValues, formState, control } = form;
  const values = useWatch({ control }) as GuestFormValues;
  const [step, setStep] = useState<EvisaStepId>('passport');
  const [uploading, setUploading] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [copiedFrom, setCopiedFrom] = useState('');
  const top = useRef<HTMLDivElement>(null);
  const shared = useMemo(() => sharedDefaults(group, guest), [group, guest]);
  const errors = errorList(formState.errors);
  const busy = pending || uploading || formState.isSubmitting;
  const progress = requiredProgress(values);
  const index = evisaSteps.findIndex((s) => s.id === step);
  const current = evisaSteps[index];

  useEffect(() => onDirtyChange?.(formState.isDirty), [formState.isDirty, onDirtyChange]);
  // Đã đối chiếu rồi mà sửa ô khác → phải đối chiếu lại.
  useEffect(() => {
    const sub = form.watch((_, { name, type }) => {
      if (type === 'change' && name && name !== 'profile.verification' && getValues('profile.verification'))
        setValue('profile.verification', '', { shouldDirty: true });
    });
    return () => sub.unsubscribe();
  }, [form, getValues, setValue]);

  const goTo = (id: EvisaStepId, focus?: StepFieldKey) => {
    setStep(id);
    top.current?.scrollIntoView({ block: 'start' });
    if (focus) setTimeout(() => setFocus(pathOf(focus)), 0);
  };
  const copyShared = () => {
    let n = 0;
    for (const key of SHARED_KEYS) {
      const value = shared[key];
      if (value && !isFilled(getValues(`profile.${key}`))) {
        setValue(`profile.${key}`, value, { shouldDirty: true, shouldValidate: true });
        n++;
      }
    }
    if (n) setValue('profile.verification', '', { shouldDirty: true });
    setCopiedFrom(
      n ? `Đã điền ${n} ô trống theo thông tin chung của đoàn.` : 'Các ô đã có dữ liệu, không ghi đè.',
    );
  };
  const submit = handleSubmit(
    async (v) => {
      setSaveError('');
      const input = {
        fullName: v.fullName.trim(),
        nationality: v.nationality,
        needsVisa: v.needsVisa,
        documentNote: v.documentNote,
        profile: v.profile,
        ...(guest
          ? {
              previous: {
                fullName: guest.fullName,
                nationality: guest.nationality,
                needsVisa: guest.needsVisa,
                documentNote: guest.documentNote,
                profile: normalizeProfile(guest.profile),
              },
            }
          : {}),
      };
      const result = await save(input);
      if (result) {
        form.reset(v);
        onSaved(result);
      } else setSaveError('Chưa lưu được hồ sơ. Thông tin đang nhập được giữ lại.');
    },
    (errs) => {
      const first = errorList(errs)[0];
      if (first) goTo(stepOf(first.key), first.key);
    },
  );

  return (
    <FormProvider {...form}>
      <form
        noValidate
        aria-label={guest ? `Sửa hồ sơ e-visa ${guest.fullName}` : 'Thêm hồ sơ e-visa'}
        className="bbk-group-plain grid min-w-0 gap-4 md:grid-cols-[13rem_minmax(0,1fr)]"
        onSubmit={(e) => void submit(e)}
      >
        <EvisaDatalists />
        <nav
          aria-label="Các bước hồ sơ e-visa"
          className="sticky top-0 z-20 min-w-0 self-start bg-sheet max-md:-mx-1 max-md:border-b max-md:border-rule max-md:px-1 max-md:pb-2"
        >
          <ol className="flex gap-1 overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
            {evisaSteps.map((s, i) => {
              const status = stepStatus(s.id, values, errors);
              const active = s.id === step;
              return (
                <li key={s.id} className="shrink-0">
                  <button
                    type="button"
                    aria-current={active ? 'step' : undefined}
                    onClick={() => goTo(s.id)}
                    className={cn(
                      'text-body-sm flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left',
                      active ? 'bg-primary-wash font-semibold text-ink' : 'text-ink-2 hover:bg-sheet-2',
                    )}
                  >
                    <StepIcon index={i} state={status.state} />
                    <span className="grid min-w-0">
                      <span className="truncate">{s.title}</span>
                      <span
                        className={cn(
                          'text-caption font-normal',
                          status.state === 'error' ? 'text-danger' : 'text-ink-3',
                          'max-md:hidden',
                        )}
                      >
                        {status.errors
                          ? `${status.errors} lỗi`
                          : status.missing
                            ? `Thiếu ${status.missing}`
                            : s.optional
                              ? 'Tuỳ chọn'
                              : status.state === 'done'
                                ? 'Đủ'
                                : ''}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="mt-3 hidden gap-1 px-2.5 md:grid">
            <meter
              min={0}
              max={progress.total}
              value={progress.done}
              className="h-2 w-full"
              aria-label="Tiến độ trường bắt buộc"
            />
            <span className="text-caption text-ink-3">
              {progress.done}/{progress.total} mục bắt buộc
            </span>
          </div>
        </nav>

        <div ref={top} className="grid min-w-0 scroll-mt-20 content-start gap-4 md:scroll-mt-4">
          <label className="text-body-sm flex items-center gap-2">
            <input
              type="checkbox"
              className="size-4 accent-primary"
              {...form.register('needsVisa')}
              disabled={busy}
            />
            Khách cần làm e-visa
            {!values.needsVisa && <span className="text-ink-3">· không tính thiếu hồ sơ</span>}
          </label>
          {formState.submitCount > 0 && errors.length > 0 && (
            <div role="alert" className="text-body-sm rounded-lg border border-danger bg-danger-wash p-3">
              <p className="flex items-center gap-1.5 font-semibold text-danger">
                <AlertCircle aria-hidden className="size-4" /> Còn {errors.length} lỗi cần sửa trước khi lưu
              </p>
              <ul className="mt-1.5 grid gap-1">
                {errors.map((e) => (
                  <li key={e.key}>
                    <button
                      type="button"
                      className="text-left underline underline-offset-2"
                      onClick={() => goTo(stepOf(e.key), e.key)}
                    >
                      {stepField(e.key).label}: {e.message}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {!guest && (current.id === 'trip' || current.id === 'contact') && (
            <p className="rounded-md bg-sheet-2 px-3 py-2 text-caption text-ink-2">
              Đã điền sẵn theo thông tin chung của đoàn (ngày đi, cửa khẩu, lưu trú, email…). Sửa riêng nếu
              khách này khác.
            </p>
          )}
          <header className="grid gap-0.5">
            <h3 className="text-section font-semibold text-ink">
              {index + 1}. {current.title}
            </h3>
            <p className="text-caption text-ink-3">{current.hint}</p>
          </header>

          {current.id === 'review' ? (
            <EvisaReview values={values} onEdit={goTo} busy={busy} />
          ) : (
            <>
              {current.id === 'passport' && (
                <div className="grid gap-2 rounded-lg border border-rule bg-sheet-2 p-3">
                  <EvisaFieldInput
                    name="passportDocumentId"
                    groupId={group.id}
                    disabled={busy}
                    onBusyChange={setUploading}
                  />
                  <MrzReader
                    groupId={group.id}
                    documentId={values.profile.passportDocumentId}
                    disabled={busy}
                  />
                </div>
              )}
              {current.id === 'trip' && guest && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="button" size="sm" variant="outline" disabled={busy} onClick={copyShared}>
                    <Copy aria-hidden /> Điền ô trống theo thông tin chung của đoàn
                  </Button>
                  {copiedFrom && (
                    <span role="status" className="text-caption text-ink-3">
                      {copiedFrom}
                    </span>
                  )}
                </div>
              )}
              <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">
                {current.fields
                  .filter((key) => !(current.id === 'passport' && key === 'passportDocumentId'))
                  .map((key) => (
                    <EvisaFieldInput
                      key={key}
                      name={key}
                      groupId={group.id}
                      disabled={busy}
                      onBusyChange={setUploading}
                    />
                  ))}
              </div>
              {current.extra && (
                <details
                  className="rounded-lg border border-rule p-3"
                  open={current.extra.some(
                    (k) => isFilled(values.profile[k]) || formState.errors.profile?.[k],
                  )}
                >
                  <summary className="text-body-sm cursor-pointer font-semibold text-ink-2">
                    Thông tin thêm (không bắt buộc) ·{' '}
                    {current.extra.filter((k) => isFilled(values.profile[k])).length}/{current.extra.length}{' '}
                    đã nhập
                  </summary>
                  <div className="mt-3 grid gap-x-4 gap-y-3 sm:grid-cols-2">
                    {current.extra.map((key) => (
                      <EvisaFieldInput
                        key={key}
                        name={key}
                        groupId={group.id}
                        disabled={busy}
                        onBusyChange={setUploading}
                      />
                    ))}
                  </div>
                </details>
              )}
            </>
          )}

          {saveError && (
            <p role="alert" className="text-body-sm text-danger">
              {saveError}
            </p>
          )}
          <div className="sticky bottom-0 z-10 -mx-1 flex flex-wrap items-center gap-2 border-t border-rule bg-sheet px-1 py-3">
            <Button type="submit" disabled={busy}>
              {formState.isSubmitting || pending ? 'Đang lưu…' : guest ? 'Lưu hồ sơ' : 'Thêm khách'}
            </Button>
            {onCancel && (
              <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
                Huỷ
              </Button>
            )}
            <span className="min-w-0 flex-1 text-caption text-ink-3">
              {values.needsVisa && progress.done < progress.total
                ? `Thiếu ${progress.total - progress.done} mục — vẫn lưu được để bổ sung sau.`
                : 'Đủ mục bắt buộc.'}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={index === 0}
              onClick={() => goTo(evisaSteps[index - 1].id)}
            >
              <ArrowLeft aria-hidden /> Trước
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={index === evisaSteps.length - 1}
              onClick={() => goTo(evisaSteps[index + 1].id)}
            >
              Tiếp <ArrowRight aria-hidden />
            </Button>
          </div>
        </div>
      </form>
    </FormProvider>
  );
}

function StepIcon({ index, state }: { index: number; state: string }) {
  const base = 'grid size-6 shrink-0 place-items-center rounded-full text-caption font-semibold';
  if (state === 'error')
    return (
      <span className={cn(base, 'text-white bg-danger')} aria-label="Có lỗi">
        !
      </span>
    );
  if (state === 'done')
    return (
      <span className={cn(base, 'text-white bg-success')} aria-label="Đủ">
        <Check className="size-3.5" />
      </span>
    );
  if (state === 'missing')
    return <span className={cn(base, 'border border-dashed border-ink-3 text-ink-2')}>{index + 1}</span>;
  return (
    <span className={cn(base, 'text-ink-3')}>
      <CircleDashed aria-hidden className="size-5" />
    </span>
  );
}

/** Bước cuối (GOV.UK "Check answers"): tóm tắt theo bước, sửa nhanh, đối chiếu và ghi chú. */
function EvisaReview({
  values,
  onEdit,
  busy,
}: {
  values: GuestFormValues;
  onEdit: (step: EvisaStepId, focus?: StepFieldKey) => void;
  busy: boolean;
}) {
  const { register, setValue } = useFormContext<GuestFormValues>();
  const display = (key: StepFieldKey) => {
    const raw = valueOf(values, key);
    if (!isFilled(raw)) return null;
    const f = stepField(key);
    if (f.kind === 'country') return countryLabel(String(raw));
    if (key === 'portraitDocumentId' || key === 'passportDocumentId') return `Đã chọn ảnh #${raw}`;
    return f.options?.find(([v]) => v === raw)?.[1] ?? String(raw);
  };
  return (
    <div className="grid gap-4">
      {evisaSteps
        .filter((s) => s.id !== 'review')
        .map((s) => {
          const keys = [...s.fields, ...(s.extra ?? [])].filter(
            (k) => stepField(k).required || isFilled(valueOf(values, k)),
          );
          return (
            <section key={s.id} className="rounded-lg border border-rule">
              <div className="flex items-center justify-between gap-2 border-b border-rule px-3 py-2">
                <h4 className="text-body-sm font-semibold text-ink">{s.title}</h4>
                <Button type="button" size="sm" variant="ghost" onClick={() => onEdit(s.id)}>
                  <Pencil aria-hidden /> Sửa
                </Button>
              </div>
              {keys.length ? (
                <dl className="text-body-sm grid gap-x-4 px-3 py-2 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]">
                  {keys.map((k) => {
                    const shown = display(k);
                    return (
                      <div key={k} className="contents">
                        <dt className="py-1 text-ink-3">{stepField(k).label}</dt>
                        <dd className={cn('py-1 break-words', !shown && 'text-danger')}>
                          {shown ?? (
                            <button
                              type="button"
                              className="underline underline-offset-2"
                              onClick={() => onEdit(s.id, k)}
                            >
                              Chưa có — bổ sung
                            </button>
                          )}
                        </dd>
                      </div>
                    );
                  })}
                </dl>
              ) : (
                <p className="px-3 py-2 text-caption text-ink-3">Chưa nhập.</p>
              )}
            </section>
          );
        })}
      <label className="text-body-sm flex items-start gap-2 rounded-lg border border-rule-strong p-3">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-primary"
          disabled={busy}
          checked={values.profile.verification === 'CHECKED'}
          onChange={(e) =>
            setValue('profile.verification', e.target.checked ? 'CHECKED' : '', { shouldDirty: true })
          }
        />
        <span>
          <strong>Đã đối chiếu với hộ chiếu và tài liệu gốc</strong>
          <span className="block text-caption text-ink-3">
            Sửa bất kỳ ô nào sau khi tick sẽ bỏ tick để đối chiếu lại.
          </span>
        </span>
      </label>
      <label className="grid gap-1.5 text-caption font-semibold text-ink-2">
        Ghi chú hồ sơ / thông tin cần partner bổ sung
        <Textarea rows={2} maxLength={2000} disabled={busy} {...register('documentNote')} />
      </label>
      <a
        className="text-body-sm inline-flex items-center gap-1 text-primary underline"
        href="https://evisa.gov.vn"
        target="_blank"
        rel="noreferrer"
      >
        Cổng e-visa chính thức <ExternalLink aria-hidden className="size-3.5" />
      </a>
    </div>
  );
}
