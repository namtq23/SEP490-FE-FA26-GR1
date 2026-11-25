/*
 * Đọc MRZ hộ chiếu chuẩn ICAO 9303 TD3 (2 dòng × 44 ký tự) từ chữ OCR.
 * OCR hay nhầm O/0, I/1, S/5, B/8… nên trường số được sửa theo kiểu số và ngược lại; số kiểm tra (check digit)
 * cho biết trường nào đọc đúng — trường sai không tự điền.
 */
export interface MrzResult {
  documentType: string;
  issuingState: string;
  surname: string;
  givenNames: string;
  /** Tên đọc sạch (không phải dọn nhiễu) — tên không có số kiểm tra nên chỉ tự điền khi sạch. */
  namesClean: boolean;
  passportNumber: string;
  nationality: string;
  dateOfBirth: string;
  sex: '' | 'M' | 'F' | 'X';
  expiryDate: string;
  /** Kết quả số kiểm tra theo trường. */
  valid: { passportNumber: boolean; dateOfBirth: boolean; expiryDate: boolean; composite: boolean };
}

const LEN = 44;
const TO_DIGIT: Record<string, string> = {
  O: '0',
  Q: '0',
  D: '0',
  U: '0',
  I: '1',
  L: '1',
  Z: '2',
  S: '5',
  G: '6',
  T: '7',
  B: '8',
};
const TO_ALPHA: Record<string, string> = { '0': 'O', '1': 'I', '2': 'Z', '5': 'S', '6': 'G', '8': 'B' };
const digits = (s: string) => s.replace(/[A-Z]/g, (c) => TO_DIGIT[c] ?? c);
const alpha = (s: string) => s.replace(/[0-9]/g, (c) => TO_ALPHA[c] ?? c);

export function checkDigit(field: string) {
  const weights = [7, 3, 1];
  let sum = 0;
  for (let i = 0; i < field.length; i++) {
    const c = field[i];
    const v = c === '<' ? 0 : /[0-9]/.test(c) ? Number(c) : c.charCodeAt(0) - 55;
    sum += v * weights[i % 3];
  }
  return String(sum % 10);
}

/** YYMMDD → YYYY-MM-DD. Ngày sinh: năm lớn hơn năm nay → thế kỷ 20; ngày hết hạn luôn 20xx. */
function isoDate(yymmdd: string, kind: 'birth' | 'expiry', today: Date) {
  if (!/^\d{6}$/.test(yymmdd)) return '';
  const yy = Number(yymmdd.slice(0, 2));
  const century = kind === 'expiry' || yy <= today.getUTCFullYear() % 100 ? 2000 : 1900;
  const iso = `${century + yy}-${yymmdd.slice(2, 4)}-${yymmdd.slice(4, 6)}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? iso : '';
}

/** Chuẩn hoá một dòng OCR: bỏ khoảng trắng, các ký tự giống '<' (« ‹ ( [ {) → '<'. */
const clean = (line: string) =>
  line
    .toUpperCase()
    .replace(/\s+/g, '')
    .replace(/[«‹([{]/g, '<')
    .replace(/[^A-Z0-9<]/g, '');

/** Tìm 2 dòng MRZ trong chữ OCR: dòng 1 bắt đầu bằng "P", dòng 2 ngay sau, mỗi dòng ~44 ký tự. */
export function findMrzLines(text: string): [string, string] | null {
  const lines = text
    .split(/\r?\n/)
    .map(clean)
    .filter((l) => l.length >= 5);
  // Dòng 1 hay bị OCR bỏ bớt '<' đệm: chỉ cần "P" + mã nước + có '<' (ngăn họ/tên).
  // Dòng 2 phải đủ tới ngày hết hạn (28 ký tự) và nhiều chữ số (số hộ chiếu, ngày sinh, hạn).
  for (let i = 0; i < lines.length - 1; i++)
    if (
      /^P[A-Z<][A-Z<]{3}[A-Z]/.test(lines[i]) &&
      lines[i].includes('<') &&
      lines[i + 1].length >= 28 &&
      (lines[i + 1].match(/[0-9]/g)?.length ?? 0) >= 10
    )
      return [lines[i], lines[i + 1]];
  return null;
}

/**
 * Dòng 2: 28 ký tự đầu có số kiểm tra riêng. Phần sau (số cá nhân + 2 số kiểm tra) OCR hay đọc '<' đệm thành
 * K/L/C và chèn thừa ký tự → dòng dài hơn 44. Ký tự cuối luôn là số kiểm tra tổng; phần giữa toàn ký tự đệm
 * thì dựng lại thành 15 '<'.
 */
function fixLine2(raw: string) {
  if (raw.length <= 28) return raw.padEnd(LEN, '<');
  const head = raw.slice(0, 28);
  const middle = raw.slice(28, -1);
  const last = raw.slice(-1);
  if (/^[<KLC]*$/.test(middle)) return head + '<'.repeat(15) + last;
  return (head + middle.padEnd(15, '<').slice(0, 15) + last).slice(0, LEN);
}

/**
 * Họ/tên không có số kiểm tra. Dọn nhiễu hay gặp ('<<' đọc thành '<K<' / '<L<', đuôi '<<<' thành 'LLL…')
 * và báo `clean = false` khi phải dọn hoặc còn mẩu 1 chữ cái — giao diện không tự điền tên lúc đó.
 */
function parseNames(raw: string) {
  const original = alpha(raw);
  let s = original.replace(/<[<KLC]*$/, '');
  s = s.replace(/<[KLC]</g, '<<');
  const [surname = '', ...rest] = s.split('<<');
  const name = (part: string) => part.replace(/</g, ' ').replace(/\s+/g, ' ').trim();
  const tokens = [...name(surname).split(' '), ...name(rest.join(' ')).split(' ')].filter(Boolean);
  const clean =
    !/<[KLC]</.test(original) &&
    /<<[A-Z]/.test(s) &&
    !/[KLC]{3,}$/.test(original.replace(/<+$/, '')) &&
    tokens.every((t) => t.length >= 2);
  return { surname: name(surname), givenNames: name(rest.join('<<')), clean };
}

export function parseMrz(text: string, today = new Date()): MrzResult | null {
  const lines = findMrzLines(text);
  if (!lines) return null;
  const l1 = lines[0].padEnd(LEN, '<');
  const l2 = fixLine2(lines[1]);
  const names = parseNames(lines[0].slice(5));

  const passportRaw = l2.slice(0, 9);
  const passportCheck = digits(l2[9]);
  // Số hộ chiếu có thể có cả chữ lẫn số: chỉ sửa sang số khi cách đó làm khớp số kiểm tra.
  const passportNumber =
    [passportRaw, digits(passportRaw)].find((p) => checkDigit(p) === passportCheck) ?? passportRaw;
  const dob = digits(l2.slice(13, 19));
  const expiry = digits(l2.slice(21, 27));
  const composite =
    passportNumber + passportCheck + dob + digits(l2[19]) + expiry + digits(l2[27]) + l2.slice(28, 43);
  const sexChar = l2[20];
  return {
    documentType: alpha(l1.slice(0, 2)).replace(/</g, ''),
    issuingState: alpha(l1.slice(2, 5)).replace(/</g, ''),
    surname: names.surname,
    givenNames: names.givenNames,
    namesClean: names.clean,
    passportNumber: passportNumber.replace(/</g, ''),
    nationality: alpha(l2.slice(10, 13)).replace(/</g, ''),
    dateOfBirth: isoDate(dob, 'birth', today),
    sex: sexChar === 'M' || sexChar === 'F' ? sexChar : sexChar === '<' || sexChar === 'X' ? 'X' : '',
    expiryDate: isoDate(expiry, 'expiry', today),
    valid: {
      passportNumber: checkDigit(passportNumber) === passportCheck,
      dateOfBirth: checkDigit(dob) === digits(l2[19]),
      expiryDate: checkDigit(expiry) === digits(l2[27]),
      composite: checkDigit(composite) === digits(l2[43]),
    },
  };
}

/** Loại giấy tờ trong MRZ → loại hộ chiếu trên form (P/PO/PP phổ thông, PD ngoại giao, PS công vụ). */
export function passportTypeLabel(documentType: string) {
  const t = documentType.toUpperCase();
  if (t === 'PD') return 'Ngoại giao';
  if (t === 'PS') return 'Công vụ';
  return t.startsWith('P') ? 'Phổ thông' : '';
}
