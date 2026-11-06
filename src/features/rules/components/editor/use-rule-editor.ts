import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { today } from '@/lib/clock';
import type { ServiceType } from '@/types/common';
import { useSaveException, useSaveRule, useSaveSharedDraft, useProposeShared } from '../../hooks/use-rules';
import { SCOPE_ATTRIBUTES, type RuleKind } from '../../services/rule.types';
import {
  changeRuleService,
  EXCEPTION_SCOPE,
  initialValues,
  type EditableRule,
  type EditorMode,
} from './editor-config';
import { createRuleFormSchema, toRuleLike, type RuleFormValues } from './rule-form';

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
    resolver: zodResolver(createRuleFormSchema(opts.mode)),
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
      // Bỏ phạm vi không dùng cho ngoại lệ (hạng sao, mùa, khu vực) — ngoại lệ cũ có thể còn lưu.
      const hidden = new Set<string>(SCOPE_ATTRIBUTES.filter((a) => !EXCEPTION_SCOPE.includes(a)));
      const input = {
        ...core,
        conditions: core.conditions.filter((c) => !hidden.has(c.attribute)),
        kind: r.kind as RuleKind,
        status: values.status,
        supplierId: r.supplierId ?? '',
        documentRef: r.documentRef,
      };
      saveException.mutate({ id: opts.rule?.id, input }, done);
    } else {
      saveRule.mutate(
        { id: opts.rule?.id, input: { ...core, kind: r.kind as RuleKind, status: values.status } },
        done,
      );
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
  const changeService = (service: ServiceType) => {
    const next = changeRuleService(form.getValues(), opts.mode, service);
    const options = { shouldDirty: true, shouldValidate: form.formState.isSubmitted };
    form.setValue('serviceTypes', next.serviceTypes, options);
    form.setValue('kind', next.kind, options);
    form.setValue('scope.star_tier', next.scope.star_tier, options);
    form.setValue('scope.region', next.scope.region, options);
    form.setValue('supplierId', next.supplierId, options);
    form.clearErrors(['serviceTypes', 'kind', 'supplierId', 'scope.star_tier', 'scope.region']);
  };
  return { form, submit, proposeShared, saveAndPropose, pending, changeService };
}
