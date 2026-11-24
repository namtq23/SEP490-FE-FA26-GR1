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
export function parseGuestGrid(grid: (string | number)[][]) {
  if (!grid.length || guestHeaders.some((v, i) => String(grid[0][i] ?? '').trim() !== v))
    throw new Error('Dùng đúng mẫu danh sách khách (9 cột).');
  const rows = grid.slice(1).filter((r) => r.some((c) => String(c).trim()));
  if (!rows.length || rows.length > 500) throw new Error('Nhập từ 1 đến 500 khách mỗi lần.');
  function date(value: string | number | undefined, line: number) {
    if (value === undefined || value === '') return '';
    let text = String(value).trim();
    if (typeof value === 'number')
      text = new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000).toISOString().slice(0, 10);
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(text)) text = text.split('/').reverse().join('-');
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(text) ||
      Number.isNaN(Date.parse(text)) ||
      new Date(text).toISOString().slice(0, 10) !== text
    )
      throw new Error(`Dòng ${line}: ngày không hợp lệ; dùng YYYY-MM-DD hoặc DD/MM/YYYY.`);
    return text;
  }
  return rows.map((r, i) => {
    const get = (n: number) => String(r[n] ?? '').trim();
    if (!get(0)) throw new Error(`Dòng ${i + 2}: thiếu họ tên.`);
    const sex = get(3).toUpperCase();
    if (!['', 'M', 'F', 'X'].includes(sex)) throw new Error(`Dòng ${i + 2}: giới tính dùng M, F hoặc X.`);
    const visa = get(7).toLowerCase();
    if (!['', 'có', 'không', 'yes', 'no', '1', '0'].includes(visa))
      throw new Error(`Dòng ${i + 2}: Cần visa dùng Có hoặc Không.`);
    return {
      fullName: get(0),
      nationality: get(1),
      needsVisa: !['không', 'no', '0'].includes(visa),
      documentNote: get(8),
      profile: {
        dateOfBirth: date(r[2], i + 2),
        sex,
        passportNumber: get(4),
        passportIssuedOn: date(r[5], i + 2),
        passportExpiresOn: date(r[6], i + 2),
      },
    };
  });
}
