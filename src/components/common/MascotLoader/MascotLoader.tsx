import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

/** URL các khung hình mascot (chỉ URL, ảnh chỉ tải khi hiển thị). */
const FRAME_URLS = import.meta.glob<string>('@/assets/mascot/*/frame_*.png', {
  eager: true,
  query: '?url',
  import: 'default',
});

const ACTIONS = Object.keys(FRAME_URLS).reduce<Record<string, string[]>>((acc, path) => {
  const action = path.split('/').at(-2) ?? 'coffee';
  (acc[action] ??= []).push(FRAME_URLS[path]);
  return acc;
}, {});
for (const frames of Object.values(ACTIONS)) frames.sort();

const CAPTIONS: Record<string, string> = {
  backpack_walk: 'Đang lên đường…',
  coffee: 'Pha ly cà phê, đợi chút nhé…',
  map_reading: 'Đang dò bản đồ…',
  paper_plane: 'Đang bay tới nơi…',
  phone_call: 'Đang gọi nhà cung cấp…',
};

const FRAME_MS = 140;

interface MascotLoaderProps {
  /** Chờ bao lâu mới hiện (tránh nháy khi tải nhanh). */
  delayMs?: number;
  size?: 'sm' | 'lg';
  className?: string;
}

/** Màn chờ: mascot BBK Agent chạy 1 trong 5 hành động (ngẫu nhiên mỗi lần), giảm chuyển động → đứng yên. */
export function MascotLoader({ delayMs = 0, size = 'lg', className }: MascotLoaderProps) {
  const action = useMemo(() => {
    const keys = Object.keys(ACTIONS);
    return keys[Math.floor(Math.random() * keys.length)];
  }, []);
  const frames = useMemo(() => ACTIONS[action] ?? [], [action]);
  const [frame, setFrame] = useState(0);
  const [visible, setVisible] = useState(delayMs === 0);

  useEffect(() => {
    if (delayMs === 0) return;
    const t = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(t);
  }, [delayMs]);

  useEffect(() => {
    // Tải trước cả 6 khung để vòng lặp không giật.
    frames.forEach((src) => {
      const img = new Image();
      img.src = src;
    });
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setFrame((f) => (f + 1) % frames.length), FRAME_MS);
    return () => window.clearInterval(t);
  }, [frames]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-3 transition-opacity duration-300',
        visible ? 'opacity-100' : 'opacity-0',
        className,
      )}
    >
      {frames.length > 0 && (
        <img
          src={frames[frame]}
          alt=""
          aria-hidden
          draggable={false}
          className={cn('select-none [image-rendering:pixelated]', size === 'lg' ? 'size-36' : 'size-24')}
        />
      )}
      <span className="text-caption text-ink-3">{CAPTIONS[action] ?? 'Đang tải…'}</span>
    </div>
  );
}
