import { zodResolver } from '@hookform/resolvers/zod';
import { Star } from 'lucide-react';
import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { EditSheet } from '@/components/common/EditSheet';
import { fieldA11y, FormField } from '@/components/common/Form';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSaveStarTier } from '../../hooks/use-catalog';
import { EQUIVALENT_TIER_LABELS, type EquivalentTier, type StarTier } from '../../services/catalog.types';
import {
  starTierFormValues,
  starTierSchema,
  toStarTierInput,
  type StarTierFormOutput,
  type StarTierFormValues,
} from './star-tier-form';

interface StarTierSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  tier?: StarTier;
  tiers: StarTier[];
}

const TIERS = Object.keys(EQUIVALENT_TIER_LABELS) as EquivalentTier[];

/** Sheet thêm/sửa hạng sao (Cấu hình › Hạng sao). */
export function StarTierSheet({ open, onOpenChange, tier, tiers }: StarTierSheetProps) {
  const schema = useMemo(() => starTierSchema(tiers, tier?.id), [tiers, tier?.id]);
  const form = useForm<StarTierFormValues, unknown, StarTierFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: starTierFormValues(tier),
    mode: 'onTouched',
  });
  const save = useSaveStarTier();
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (open) form.reset(starTierFormValues(tier));
  }, [open, tier, form]);

  const submit = form.handleSubmit((values) =>
    save.mutate(
      { id: tier?.id, input: toStarTierInput(values, tier) },
      { onSuccess: () => onOpenChange(false) },
    ),
  );

  return (
    <EditSheet
      open={open}
      onOpenChange={onOpenChange}
      title={tier ? `Sửa hạng ${tier.name}` : 'Thêm hạng sao'}
      description="Hạng tương đương dùng để so sánh khách sạn cùng hạng và làm phạm vi quy tắc giá."
      icon={Star}
      dirty={isDirty}
      onSubmit={submit}
      submitting={save.isPending}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField labelStyle="caps" id="tier-code" label="Mã" required error={errors.code?.message}>
          <Input
            {...fieldA11y('tier-code', errors.code?.message)}
            {...form.register('code')}
            className="font-mono uppercase"
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="tier-name"
          label="Tên hiển thị"
          required
          error={errors.name?.message}
        >
          <Input
            {...fieldA11y('tier-name', errors.name?.message)}
            {...form.register('name')}
            placeholder="5★ quốc tế"
          />
        </FormField>
        <FormField labelStyle="caps" id="tier-stars" label="Số sao" required>
          <Controller
            control={form.control}
            name="stars"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="tier-stars" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {['3', '4', '5'].map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}★
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
        <FormField
          labelStyle="caps"
          id="tier-equivalent"
          label="Hạng tương đương"
          required
          error={errors.equivalentTier?.message}
        >
          <Controller
            control={form.control}
            name="equivalentTier"
            render={({ field }) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger
                  id="tier-equivalent"
                  className="w-full"
                  aria-invalid={!!errors.equivalentTier}
                  aria-describedby={errors.equivalentTier ? 'tier-equivalent-error' : undefined}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIERS.map((t) => (
                    <SelectItem key={t} value={t}>
                      {EQUIVALENT_TIER_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
        </FormField>
      </div>
    </EditSheet>
  );
}
