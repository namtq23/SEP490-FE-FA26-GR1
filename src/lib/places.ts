/** Ngôn ngữ tên địa danh (trùng `PrintLanguage` của bản in báo giá). */
export type PlaceLanguage = 'vi' | 'en' | 'zh';

/**
 * Địa danh: nhận diện thành phố của một ngày (chọn minh hoạ dải điểm đến) và dịch tên địa danh
 * cho bản in. Tên tiếng Việt trong dữ liệu là nguồn; bản EN/中文 thay theo từ điển này.
 */
export type ArtKey =
  'hanoi' | 'halong' | 'danang' | 'hoian' | 'nhatrang' | 'sapa' | 'phuquoc' | 'hcm' | 'airport' | 'generic';

export interface Place {
  art: ArtKey;
  names: Record<PlaceLanguage, string>;
  /** Cách viết gặp trong dữ liệu (chữ thường), dài trước. */
  aliases: string[];
}

const PLACES: Place[] = [
  { art: 'halong', names: { vi: 'Vịnh Hạ Long', en: 'Halong Bay', zh: '下龙湾' }, aliases: ['vịnh hạ long'] },
  { art: 'hanoi', names: { vi: 'Hà Nội', en: 'Hanoi', zh: '河内' }, aliases: ['hà nội', 'ha noi', 'hanoi'] },
  {
    art: 'halong',
    names: { vi: 'Hạ Long', en: 'Halong', zh: '下龙' },
    aliases: ['hạ long', 'ha long', 'halong'],
  },
  {
    art: 'danang',
    names: { vi: 'Đà Nẵng', en: 'Da Nang', zh: '岘港' },
    aliases: ['đà nẵng', 'da nang', 'danang'],
  },
  { art: 'hoian', names: { vi: 'Hội An', en: 'Hoi An', zh: '会安' }, aliases: ['hội an', 'hoi an'] },
  { art: 'nhatrang', names: { vi: 'Nha Trang', en: 'Nha Trang', zh: '芽庄' }, aliases: ['nha trang'] },
  { art: 'sapa', names: { vi: 'Sapa', en: 'Sapa', zh: '沙坝' }, aliases: ['sa pa', 'sapa'] },
  {
    art: 'phuquoc',
    names: { vi: 'Phú Quốc', en: 'Phu Quoc', zh: '富国岛' },
    aliases: ['phú quốc', 'phu quoc'],
  },
  {
    art: 'hcm',
    names: { vi: 'TP.HCM', en: 'Ho Chi Minh City', zh: '胡志明市' },
    aliases: ['tp.hcm', 'tp hcm', 'hồ chí minh', 'sài gòn', 'saigon'],
  },
  {
    art: 'danang',
    names: { vi: 'Bà Nà', en: 'Ba Na Hills', zh: '巴拿山' },
    aliases: ['bà nà hills', 'bà nà'],
  },
  { art: 'generic', names: { vi: 'Cần Thơ', en: 'Can Tho', zh: '芹苴' }, aliases: ['cần thơ', 'can tho'] },
  { art: 'generic', names: { vi: 'Ninh Bình', en: 'Ninh Binh', zh: '宁平' }, aliases: ['ninh bình'] },
];

const AIRPORT = /sân bay|tiễn|airport/i;

/** Thành phố nhắc tới SAU CÙNG trong chuỗi (điểm nghỉ đêm của ngày "Hà Nội – Hạ Long"). */
export function lastPlaceIn(text: string): Place | undefined {
  const lower = text.toLowerCase();
  let best: { place: Place; index: number } | undefined;
  for (const place of PLACES) {
    for (const alias of place.aliases) {
      const index = lower.lastIndexOf(alias);
      if (index >= 0 && (!best || index > best.index)) best = { place, index };
    }
  }
  return best?.place;
}

/** Các địa danh trong chuỗi theo thứ tự xuất hiện (bỏ chỗ trùng lặp/chồng nhau). */
export function placesIn(text: string): Place[] {
  const lower = text.toLowerCase();
  const hits: { index: number; end: number; place: Place }[] = [];
  for (const place of PLACES) {
    for (const alias of place.aliases) {
      for (let i = lower.indexOf(alias); i >= 0; i = lower.indexOf(alias, i + 1)) {
        hits.push({ index: i, end: i + alias.length, place });
      }
    }
  }
  hits.sort((a, b) => a.index - b.index || b.end - a.end);
  const out: Place[] = [];
  let cursor = -1;
  for (const hit of hits) {
    if (hit.index < cursor) continue;
    cursor = hit.end;
    if (!out.includes(hit.place)) out.push(hit.place);
  }
  return out;
}

/** Tên một ngày ở bản EN/中文: dịch địa danh; còn chữ Việt thì chỉ giữ chuỗi địa danh. */
export function translateDayTitle(
  title: string,
  regionName: string | undefined,
  lang: PlaceLanguage,
): string {
  const source = title.trim() || regionName || '';
  if (lang === 'vi') return source;
  const translated = translatePlaces(source, lang);
  if (!hasVietnameseMarks(translated)) return translated;
  const names = placesIn(source).map((p) => p.names[lang]);
  if (names.length) return names.join(' – ');
  return regionName ? properName(regionName, lang) : '';
}

/** Minh hoạ cho dải điểm đến: ngày tiễn sân bay → máy bay; còn lại theo thành phố cuối trong tên ngày. */
export function artForDay(title: string, regionName?: string): ArtKey {
  if (AIRPORT.test(title)) return 'airport';
  return lastPlaceIn(title)?.art ?? (regionName ? lastPlaceIn(regionName)?.art : undefined) ?? 'generic';
}

const VI_MARKS = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i;

/** Còn chữ tiếng Việt có dấu (chưa dịch). */
export function hasVietnameseMarks(text: string): boolean {
  return VI_MARKS.test(text);
}

/** Bỏ dấu cho tên riêng ở bản EN/中文: "Mường Thanh" → "Muong Thanh". */
export function stripVietnameseMarks(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\u0111/g, 'd')
    .replace(/\u0110/g, 'D');
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Thay tên địa danh trong chuỗi theo ngôn ngữ in (dài trước để "Vịnh Hạ Long" không thành "Vịnh Halong"). */
export function translatePlaces(text: string, lang: PlaceLanguage): string {
  if (lang === 'vi') return text;
  const pairs = PLACES.flatMap((p) => p.aliases.map((a) => ({ alias: a, name: p.names[lang] }))).sort(
    (a, b) => b.alias.length - a.alias.length,
  );
  return pairs.reduce(
    (out, { alias, name }) => out.replace(new RegExp(escapeRegExp(alias), 'gi'), name),
    text,
  );
}

/**
 * Tên riêng (NCC, khách sạn, người) ở bản EN/中文: bỏ dấu; bản EN dịch thêm địa danh
 * ("Mường Thanh Luxury Hạ Long" → "Muong Thanh Luxury Halong"). Bản 中文 không chen chữ Hán vào tên Latin.
 */
export function properName(text: string, lang: PlaceLanguage): string {
  if (lang === 'vi') return text;
  return stripVietnameseMarks(lang === 'en' ? translatePlaces(text, lang) : text);
}

const COUNTRIES: Record<string, Record<PlaceLanguage, string>> = {
  CN: { vi: 'Trung Quốc', en: 'China', zh: '中国' },
  TW: { vi: 'Đài Loan', en: 'Taiwan', zh: '台湾' },
  HK: { vi: 'Hồng Kông', en: 'Hong Kong', zh: '香港' },
  KR: { vi: 'Hàn Quốc', en: 'Korea', zh: '韩国' },
  JP: { vi: 'Nhật Bản', en: 'Japan', zh: '日本' },
  US: { vi: 'Mỹ', en: 'United States', zh: '美国' },
  CA: { vi: 'Canada', en: 'Canada', zh: '加拿大' },
  GB: { vi: 'Anh', en: 'United Kingdom', zh: '英国' },
  FR: { vi: 'Pháp', en: 'France', zh: '法国' },
  DE: { vi: 'Đức', en: 'Germany', zh: '德国' },
  IT: { vi: 'Ý', en: 'Italy', zh: '意大利' },
  ES: { vi: 'Tây Ban Nha', en: 'Spain', zh: '西班牙' },
  NL: { vi: 'Hà Lan', en: 'Netherlands', zh: '荷兰' },
  AU: { vi: 'Úc', en: 'Australia', zh: '澳大利亚' },
  NZ: { vi: 'New Zealand', en: 'New Zealand', zh: '新西兰' },
  VN: { vi: 'Việt Nam', en: 'Vietnam', zh: '越南' },
  SG: { vi: 'Singapore', en: 'Singapore', zh: '新加坡' },
  MY: { vi: 'Malaysia', en: 'Malaysia', zh: '马来西亚' },
  TH: { vi: 'Thái Lan', en: 'Thailand', zh: '泰国' },
  ID: { vi: 'Indonesia', en: 'Indonesia', zh: '印度尼西亚' },
  PH: { vi: 'Philippines', en: 'Philippines', zh: '菲律宾' },
  IN: { vi: 'Ấn Độ', en: 'India', zh: '印度' },
  AE: { vi: 'UAE', en: 'United Arab Emirates', zh: '阿联酋' },
  SA: { vi: 'Ả Rập Xê Út', en: 'Saudi Arabia', zh: '沙特阿拉伯' },
  QA: { vi: 'Qatar', en: 'Qatar', zh: '卡塔尔' },
  OM: { vi: 'Oman', en: 'Oman', zh: '阿曼' },
};

const fold = (v: string) =>
  v
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/đ/g, 'd')
    .trim();

/** Mã ISO từ tên quốc gia (vi / en / zh) hoặc chính mã; không nhận ra thì trả null. */
export function countryCodeOf(nameOrCode: string | null | undefined): string | null {
  if (!nameOrCode) return null;
  const key = fold(nameOrCode);
  const upper = nameOrCode.trim().toUpperCase();
  if (COUNTRIES[upper]) return upper;
  for (const [code, names] of Object.entries(COUNTRIES))
    if (Object.values(names).some((n) => fold(n) === key)) return code;
  return null;
}

/** Tên quốc gia theo mã ISO; không có trong danh mục thì trả lại mã. */
export function countryName(code: string | undefined, lang: PlaceLanguage = 'vi'): string {
  if (!code) return '';
  return COUNTRIES[code]?.[lang] ?? code;
}
