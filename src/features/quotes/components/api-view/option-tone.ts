/** Màu riêng của từng phương án (#176): A xanh chủ đạo, B vàng, C tím — để seller luôn biết đang sửa phương án nào. */
const TONES = {
  A: {
    chip: 'bg-primary-wash text-primary-ink',
    badge: 'bg-primary text-on-primary',
    edge: 'border-primary',
    top: 'border-t-primary',
    wash: 'bg-primary-wash',
  },
  B: {
    chip: 'bg-gold-wash text-gold-ink',
    badge: 'bg-gold text-white',
    edge: 'border-gold',
    top: 'border-t-gold',
    wash: 'bg-gold-wash',
  },
  C: {
    chip: 'bg-violet-wash text-violet-ink',
    badge: 'bg-violet text-white',
    edge: 'border-violet',
    top: 'border-t-violet',
    wash: 'bg-violet-wash',
  },
} as const;

export function optionTone(code: string | undefined) {
  return TONES[(code ?? 'A') as keyof typeof TONES] ?? TONES.A;
}
