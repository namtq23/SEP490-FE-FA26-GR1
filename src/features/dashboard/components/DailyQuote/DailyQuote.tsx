import { useEffect, useState } from 'react';
import mountainLake from '@/assets/backdrop/mountain-lake.jpg';
import { useBackdrop } from '@/lib/backdrop';
import { today } from '@/lib/clock';
import { cn } from '@/lib/utils';
import { QUOTES, quoteIndexFor } from './quotes';

/** Giữ mỗi câu 7 giây; mờ dần ra / hiện dần vào trong 0,7 giây. */
const HOLD_MS = 7000;
const FADE_MS = 700;

/**
 * Dải câu động lực ở "Việc của tôi": nền là hình nền đang chọn (Cấu hình › Hình nền); nền chấm thì dùng ảnh
 * Hồ trên núi. Câu tự đổi sau vài giây (bắt đầu từ câu của ngày), chữ Times, tan ra rồi hiện dần.
 * Lớp phủ tối bên trái giữ chữ trắng đọc được trên mọi ảnh, ở cả hai theme.
 */
export function DailyQuote() {
  const backdrop = useBackdrop();
  const [step, setStep] = useState(0);
  const [shown, setShown] = useState(true);

  useEffect(() => {
    const timer = shown
      ? window.setTimeout(() => setShown(false), HOLD_MS)
      : window.setTimeout(() => {
          setStep((s) => s + 1);
          setShown(true);
        }, FADE_MS);
    return () => window.clearTimeout(timer);
  }, [shown]);

  const quote = QUOTES[(quoteIndexFor(today()) + step) % QUOTES.length];

  return (
    <figure className="relative isolate flex min-h-24 items-center overflow-hidden rounded-xl px-6 py-4">
      <img
        src={backdrop.src ?? mountainLake}
        alt=""
        aria-hidden
        className="absolute inset-0 -z-10 size-full object-cover"
      />
      <span
        aria-hidden
        className="absolute inset-0 -z-10 bg-gradient-to-r from-photo-scrim/70 via-photo-scrim/40 to-photo-scrim/5"
      />
      <blockquote className="min-w-0 flex-1">
        <p
          key={step}
          className={cn(
            'font-quote text-[32px] leading-tight text-balance text-photo-ink italic transition-[opacity,filter,translate] duration-700 ease-out motion-safe:animate-in motion-safe:duration-700 motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1',
            shown ? 'opacity-100 blur-none' : 'opacity-0 blur-sm motion-reduce:blur-none',
          )}
        >
          “{quote}”
        </p>
      </blockquote>
    </figure>
  );
}
