import { guestExtraFields } from './guest-import-fields';
import { emptyProfile, profileProblems } from './guest-profile';
export const guestHeaders = [
  'Họ tên',
  'Quốc tịch',
  'Ngày sinh',
  'Giới tính',
  'Số hộ chiếu',
  'Ngày cấp',
  'Ngày hết hạn',
  'Cần visa',
  'Ghi chú',
];
export const fullGuestHeaders = [
  ...guestHeaders,
  'Ảnh hộ chiếu',
  'Ảnh chân dung',
  ...guestExtraFields.map((f) => f.label),
];
export function parseGuestGrid(grid: (string | number)[][]) {
  if (!grid.length || guestHeaders.some((v, i) => String(grid[0][i] ?? '').trim() !== v))
    throw new Error('Dùng đúng các cột đầu của mẫu danh sách khách.');
  const headers = grid[0].map((h) => String(h).trim());
  if (new Set(headers.filter(Boolean)).size !== headers.filter(Boolean).length)
    throw new Error('Tên cột bị trùng trong file Excel');
  const rows = grid
    .slice(1)
    .map((row, index) => ({ row, sourceRow: index + 2 }))
    .filter(({ row }) => row.some((c) => String(c).trim()));
  if (!rows.length || rows.length > 500) throw new Error('Nhập từ 1 đến 500 khách mỗi lần.');
  function date(value: string | number | undefined, line: number) {
    if (value === undefined || value === '') return '';
    let text = String(value).trim();
    if (typeof value === 'number' || /^\d+(?:\.\d+)?$/.test(text)) {
      const serial = Number(value);
      if (!Number.isFinite(serial) || serial < 0 || serial > 2958465)
        throw new Error(`Dòng ${line}: ngày Excel không hợp lệ`);
      text = new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 86400000).toISOString().slice(0, 10);
    }
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) text = text.split('/').reverse().join('-');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(text) ||
      Number.isNaN(Date.parse(text)) ||
      new Date(text).toISOString().slice(0, 10) !== text
    )
      throw new Error(`Dòng ${line}: ngày không hợp lệ; dùng YYYY-MM-DD hoặc DD/MM/YYYY.`);
    return text;
  }
  return rows.map(({ row: r, sourceRow }) => {
    const i = sourceRow - 2;
    const get = (n: number) => String(r[n] ?? '').trim();
    if (!get(0)) throw new Error(`Dòng ${i + 2}: thiếu họ tên.`);
    const sex = get(3).toUpperCase();
    if (!['', 'M', 'F', 'X'].includes(sex)) throw new Error(`Dòng ${i + 2}: giới tính dùng M, F hoặc X.`);
    const visa = get(7).toLowerCase();
    if (!['', 'có', 'không', 'yes', 'no', '1', '0'].includes(visa))
      throw new Error(`Dòng ${i + 2}: Cần visa dùng Có hoặc Không.`);
    const profile = {
      ...emptyProfile,
      dateOfBirth: date(r[2], sourceRow),
      sex,
      passportNumber: get(4),
      passportIssuedOn: date(r[5], sourceRow),
      passportExpiresOn: date(r[6], sourceRow),
    };
    for (const field of guestExtraFields) {
      const col = headers.indexOf(field.label);
      if (col < 0) continue;
      let value = get(col);
      if (field.type === 'date') value = date(r[col], sourceRow);
      if (field.options && value) {
        const option = field.options.find(([code, label]) =>
          [code.toLowerCase(), label.toLowerCase()].includes(value.toLowerCase()),
        );
        if (!option)
          throw new Error(
            `Dòng ${sourceRow}: ${field.label} dùng ${field.options.map(([, label]) => label).join(' / ')}`,
          );
        value = option[0];
      }
      if (value.length > (field.type === 'textarea' ? 2000 : 250))
        throw new Error(`Dòng ${sourceRow}: ${field.label} quá dài`);
      if (field.type === 'email' && value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        throw new Error(`Dòng ${sourceRow}: email không hợp lệ`);
      if (field.type === 'number' && value && !/^\d{1,12}(?:\.\d{1,2})?$/.test(value))
        throw new Error(`Dòng ${sourceRow}: ${field.label} phải là số không âm, tối đa 2 số lẻ`);
      profile[field.key] = value;
    }
    const problems = profileProblems(profile);
    if (problems.length) throw new Error(`Dòng ${sourceRow}: ${problems[0]}`);
    return {
      sourceRow,
      fullName: get(0),
      nationality: get(1),
      needsVisa: !['không', 'no', '0'].includes(visa),
      documentNote: get(8),
      profile,
    };
  });
}
