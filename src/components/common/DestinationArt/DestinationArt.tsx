import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { ArtKey } from '@/lib/places';

/**
 * Minh hoạ nét vàng mảnh cho dải điểm đến (DESIGN › destination-band): SVG 160×40, nét 1px màu
 * `gold-line` qua lớp `.destination-band__art`. Dùng ở tiêu đề ngày báo giá, bản in và đầu hồ sơ khách sạn.
 */
const ART: Record<ArtKey, ReactNode> = {
  hanoi: (
    <>
      <path d="M2 38h156" />
      <path d="M10 38V27h9v11M14.5 27v-3M24 38V31h7v7" />
      <path d="M40 38v-6h14v6M38 32l9-6 9 6M47 26v-3" />
      <path d="M66 38v-9h10v9M64 29l7-5 7 5M68 33h6" />
      <path d="M90 38V19h7v19M88 19h11M93.5 19v-4M90 25h7M90 31h7" />
      <path d="M108 38v-8h18v8M106 30l11-6 11 6M114 38v-4h6v4" />
      <path d="M136 37c4-2 8-2 12 0s6 2 10 0" />
    </>
  ),
  halong: (
    <>
      <path d="M2 38h156" />
      <path d="M6 38c1-10 4-15 8-12 2-8 7-9 9-1 2 5 3 9 3 13" />
      <path d="M34 38c1-7 3-11 6-9 2-6 6-6 8 1 1 3 2 5 2 8" />
      <path d="M98 38c1-11 5-15 9-11 2-7 8-7 10 2 1 3 2 6 2 9" />
      <path d="M128 38c1-8 3-11 6-9 2-5 6-5 8 1 1 3 2 5 2 8" />
      <path d="M64 33h18l-3 4H67z" />
      <path d="M69 33V22l7 4-7 4M76 33v-8l5 3-5 2" />
    </>
  ),
  danang: (
    <>
      <path d="M2 34h156" />
      <path d="M8 34c7-13 21-13 28 0M36 34c7-13 21-13 28 0M64 34c7-13 21-13 28 0" />
      <path d="M92 30c6 0 8-9 14-9s7 7 11 7 6-5 10-5" />
      <path d="M127 23c3-3 7-3 9 0l5-3M134 21l1-4" />
      <path d="M12 38c4-1.5 8-1.5 12 0M62 38c4-1.5 8-1.5 12 0M112 38c4-1.5 8-1.5 12 0" />
    </>
  ),
  hoian: (
    <>
      <path d="M2 38h156" />
      <path d="M8 38v-8h22v8M5 30l14-6 14 6M15 38v-4h8v4" />
      <path d="M40 38v-6h18v6M37 32l12-5 12 5" />
      <path d="M68 38v-9h20v9M65 29l13-6 13 6" />
      <path d="M100 6h56" />
      <path d="M108 6v5M108 19v3M122 6v8M122 22v3M136 6v5M136 19v3M150 6v8M150 22v3" />
      <ellipse cx="108" cy="15" rx="3.5" ry="4" />
      <ellipse cx="122" cy="18" rx="3.5" ry="4" />
      <ellipse cx="136" cy="15" rx="3.5" ry="4" />
      <ellipse cx="150" cy="18" rx="3.5" ry="4" />
    </>
  ),
  nhatrang: (
    <>
      <path d="M2 38h156" />
      <path d="M12 38V24l5-6 5 6v14M14 24h6M17 18v-4M28 38v-9l4-4 4 4v9" />
      <path d="M70 38c0-8 2-14 6-20" />
      <path d="M76 18c-5-2-9 0-12 3M76 18c5-3 9-2 12 1M76 18c-2-5-6-7-9-6M76 18c3-4 7-5 10-3" />
      <path d="M96 34c6-3 12-3 18 0s12 3 18 0 12-3 18 0" />
      <circle cx="138" cy="14" r="5" />
    </>
  ),
  sapa: (
    <>
      <path d="M2 38h156" />
      <path d="M4 38l24-25 16 15 14-10 26 20" />
      <path d="M92 38c10-4 30-4 40 0M96 34c10-4 26-4 36 0M100 30c9-3 21-3 29 0M104 26c8-3 15-3 21 0" />
      <path d="M140 38v-9l6-5 6 5v9" />
    </>
  ),
  phuquoc: (
    <>
      <path d="M2 38h156" />
      <circle cx="26" cy="16" r="7" />
      <path d="M56 38c1-9 3-15 8-21" />
      <path d="M64 17c-5-2-9 0-12 3M64 17c5-3 10-2 13 1M64 17c-1-5-5-7-8-6" />
      <path d="M98 31h22l-4 4h-14zM109 31V19l7 8-7 1" />
      <path d="M90 37c5-2 10-2 15 0M126 37c5-2 10-2 15 0" />
    </>
  ),
  hcm: (
    <>
      <path d="M2 38h156" />
      <path d="M8 38V27h10v11M22 38V20h8v18M34 38v-9h12v9" />
      <path d="M58 38V14c2-5 6-5 8 0v24M56 21h12M62 9v-3" />
      <path d="M76 38V23h10v15M90 38v-7h14v7" />
      <path d="M112 34c6-2 12-2 18 0s12 2 18 0" />
    </>
  ),
  airport: (
    <>
      <path d="M2 34c18-2 36 2 54 0s36-3 54 0 30 2 46 0" />
      <path d="M92 26l40-7c4-1 7 2 3 4l-37 9z" />
      <path d="M112 22l-7-9h4l11 8M117 27l-5 7h4l9-8M95 27l-4-6h3l6 5" />
    </>
  ),
  generic: (
    <>
      <path d="M2 38h156" />
      <path d="M8 38l20-18 12 10 10-7 20 15" />
      <circle cx="104" cy="14" r="6" />
      <path d="M90 36c6-2 12-2 18 0s12 2 18 0 12-2 18 0" />
    </>
  ),
};

interface DestinationArtProps {
  art: ArtKey;
  className?: string;
}

export function DestinationArt({ art, className }: DestinationArtProps) {
  return (
    <svg
      viewBox="0 0 160 40"
      className={cn('destination-band__art h-10 w-40 shrink-0', className)}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ART[art]}
    </svg>
  );
}
