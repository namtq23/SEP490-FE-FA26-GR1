import { countryCodeOf } from '@/lib/places';

interface SegmentLike {
  id: number | string;
  name: string;
  countries: string[];
  sortOrder: number;
  disabled?: boolean;
}

/**
 * Phân khúc gợi ý theo quốc gia của đối tác (danh bạ lưu tên, phân khúc lưu mã ISO). Nhiều phân khúc
 * cùng chứa quốc gia đó thì lấy phân khúc xếp trước (sortOrder nhỏ, rồi id nhỏ).
 */
export function suggestSegment<T extends SegmentLike>(
  partnerCountry: string | null | undefined,
  segments: T[],
) {
  const code = countryCodeOf(partnerCountry);
  if (!code) return null;
  return (
    segments
      .filter((s) => !s.disabled && s.countries.includes(code))
      .sort((a, b) => a.sortOrder - b.sortOrder || Number(a.id) - Number(b.id))[0] ?? null
  );
}
