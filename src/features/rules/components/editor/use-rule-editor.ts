import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { today } from '@/lib/clock';
import { useSaveException, useSaveRule, useSaveSharedDraft, useProposeShared } from '../../hooks/use-rules';
import type { PriceException, PriceRule, RuleKind } from '../../services/rule.types';
import { initialValues, type EditableRule, type EditorMode } from './editor-config';
import { ruleFormSchema, toRuleLike, type RuleFormValues } from './rule-form';

/** Logic trình sửa quy tắc: form zod, lưu theo chế độ (quy tắc · ngoại lệ · dùng chung), đề xuất dùng chung. */
export function useRuleEditor(opts: {
  mode: EditorMode;
  open: boolean;
  rule?: EditableRule;
  /** Tạo mới từ mẫu (Nhân bản). */
  template?: EditableRule;
  onDone: () => void;
  /** Sau khi lưu: id bản ghi (vd chọn nháp mới ở màn Dùng chung). */
  onSaved?: (id: string) => void;
}) {
  const navigate = useNavigate();
  const form = useForm<RuleFormValues>({
    resolver: zodResolver(ruleFormSchema),
    defaultValues: initialValues(opts.mode, today(), opts.rule, opts.template),
    mode: 'onTouched',
  });
  const saveRule = useSaveRule();
  const saveException = useSaveException();
  const saveShared = useSaveSharedDraft();
  const propose = useProposeShared();

  useEffect(() => {
    if (opts.open) form.reset(initialValues(opts.mode, today(), opts.rule, opts.template));
  }, [opts.open, opts.mode, opts.rule, opts.template, form]);

  const done = {
    onSuccess: (saved: { id: string }) => {
      opts.onDone();
      opts.onSaved?.(saved.id);
    },
  };

  const submit = form.handleSubmit((values) => {
    const r = toRuleLike(values);
    const core = {
      name: r.name,
      value: r.value,
      serviceTypes: r.serviceTypes,
      conditions: r.conditions,
      validFrom: r.validFrom,
      validTo: r.validTo,
      focPolicy: r.focPolicy,
      minNights: r.minNights,
      note: r.note,
    };
    if (opts.mode === 'shared') {
      saveShared.mutate({ id: opts.rule?.id, input: { ...core, kind: r.kind } }, done);
    } else if (opts.mode === 'exception') {
      if (!r.supplierId) {
        form.setError('supplierId', { message: 'Chọn nhà cung cấp' }, { shouldFocus: true });
        return;
      }
      const status = (opts.rule as PriceException | undefined)?.status ?? 'active';
      const input = {
        ...core,
        kind: r.kind as RuleKind,
        status,
        supplierId: r.supplierId ?? '',
        documentRef: r.documentRef,
      };
      saveException.mutate({ id: opts.rule?.id, input }, done);
    } else {
      const status = (opts.rule as PriceRule | undefined)?.status ?? 'active';
      saveRule.mutate({ id: opts.rule?.id, input: { ...core, kind: r.kind as RuleKind, status } }, done);
    }
  });

  /** "Đề xuất dùng chung": tạo nháp dùng chung từ form hiện tại rồi mở màn Quy tắc dùng chung. */
  const proposeShared = form.handleSubmit((values) => {
    const r = toRuleLike(values);
    saveShared.mutate(
      {
        input: {
          name: r.name,
          kind: r.kind,
          value: r.value,
          serviceTypes: r.serviceTypes,
          conditions: r.conditions,
          validFrom: r.validFrom,
          validTo: r.validTo,
          focPolicy: r.focPolicy,
          minNights: r.minNights,
          note: r.note,
        },
      },
      {
        onSuccess: (shared) => {
          opts.onDone();
          navigate(`/rules/shared?id=${shared.id}`);
        },
      },
    );
  });

  /** Dùng chung: lưu nháp rồi gửi Tổng quản duyệt ngay. */
  const saveAndPropose = form.handleSubmit((values) => {
    const r = toRuleLike(values);
    const { supplierId, documentRef, ...input } = r;
    void supplierId;
    void documentRef;
    saveShared.mutate(
      { id: opts.rule?.id, input },
      { onSuccess: (shared) => propose.mutate(shared.id, done) },
    );
  });

  const pending = saveRule.isPending || saveException.isPending || saveShared.isPending || propose.isPending;
  return { form, submit, proposeShared, saveAndPropose, pending };
}
