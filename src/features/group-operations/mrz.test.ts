import { describe, expect, it } from 'vitest';
import { checkDigit, parseMrz, passportTypeLabel } from './mrz';

const today = new Date('2026-11-25T00:00:00Z');
/** Mẫu chuẩn trong tài liệu ICAO 9303 phần 4. */
const ICAO = ['P<UTOERIKSSON<<ANNA<MARIA<<<<<<<<<<<<<<<<<<<', 'L898902C36UTO7408122F1204159ZE184226B<<<<<10'];

/** Dựng dòng 2 TD3 với số kiểm tra đúng. */
function line2(passport: string, nat: string, dob: string, sex: string, expiry: string) {
  const p = passport.padEnd(9, '<');
  const personal = '<'.repeat(14);
  const body =
    p + checkDigit(p) + nat + dob + checkDigit(dob) + sex + expiry + checkDigit(expiry) + personal + '<';
  const composite = p + checkDigit(p) + dob + checkDigit(dob) + expiry + checkDigit(expiry) + personal + '<';
  return body + checkDigit(composite);
}

describe('Đọc MRZ hộ chiếu (TD3)', () => {
  it('đọc đúng mẫu ICAO và kiểm tra số kiểm tra', () => {
    expect(checkDigit('L898902C3')).toBe('6');
    const r = parseMrz(ICAO.join('\n'), today)!;
    expect(r).toMatchObject({
      documentType: 'P',
      surname: 'ERIKSSON',
      givenNames: 'ANNA MARIA',
      passportNumber: 'L898902C3',
      nationality: 'UTO',
      dateOfBirth: '1974-08-12',
      sex: 'F',
      expiryDate: '2012-04-15',
      valid: { passportNumber: true, dateOfBirth: true, expiryDate: true, composite: true },
    });
  });
  it('chịu được lỗi OCR thường gặp: khoảng trắng, O↔0, « thay <, chữ thừa trước MRZ', () => {
    const l2 = line2('E12345678', 'CHN', '900512', 'M', '330101');
    const noisy = [
      'PEOPLES REPUBLIC OF CHINA',
      'POCHNZHANG << WEI <<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<',
      l2.replace('900512', '9OO5l2'.toUpperCase()).replace(/<</, '««'),
    ].join('\n');
    const r = parseMrz(noisy, today)!;
    expect(r).toMatchObject({
      documentType: 'PO',
      surname: 'ZHANG',
      givenNames: 'WEI',
      passportNumber: 'E12345678',
      nationality: 'CHN',
      dateOfBirth: '1990-05-12',
      sex: 'M',
      expiryDate: '2033-01-01',
    });
    expect(r.valid).toEqual({ passportNumber: true, dateOfBirth: true, expiryDate: true, composite: true });
  });
  it('trường đọc sai thì số kiểm tra báo sai để không tự điền', () => {
    const l2 = line2('E12345678', 'CHN', '900512', 'M', '330101');
    const r = parseMrz(['POCHNZHANG<<WEI', l2.replace('E12345678', 'E12345679')].join('\n'), today)!;
    expect(r.valid.passportNumber).toBe(false);
    expect(r.valid.dateOfBirth).toBe(true);
  });
  it('chữ OCR thật (tesseract): dòng 2 dài thừa vẫn khớp số kiểm tra, tên nhiễu thì báo không sạch', () => {
    // Thu từ tesseract.js trên ảnh mẫu: '<' bị đọc thành K/L, chèn thừa ký tự.
    const samples = [
      ['POCHNZHANG<L<KHEI<<<<L<L<LLLLLLLLLLLLLLLLLLLLLLL', 'E123456782CHN9005123M3301018<<<<<<<<K<K<K<<<<<8'],
      ['POCHNZHANG<<HWEI<<<<<L<<L<LLLLLLLLLLLLLLLLLLLLLL', 'E123456782CHN9005123M3301018<<<<<<<<<<<<L<<K<8'],
    ].map((lines) => lines.join('\n'));
    for (const text of samples) {
      const r = parseMrz(text, today)!;
      expect(r).toMatchObject({
        passportNumber: 'E12345678',
        dateOfBirth: '1990-05-12',
        sex: 'M',
        expiryDate: '2033-01-01',
      });
      expect(r.valid).toEqual({ passportNumber: true, dateOfBirth: true, expiryDate: true, composite: true });
      expect(r.surname).toBe('ZHANG');
      expect(r.namesClean).toBe(false);
    }
    expect(parseMrz(ICAO.join('\n'), today)!.namesClean).toBe(true);
  });
  it('không thấy MRZ thì trả null', () => {
    expect(parseMrz('PASSPORT\nNAME ZHANG WEI', today)).toBeNull();
  });
  it('loại giấy tờ → loại hộ chiếu', () => {
    expect(['P', 'PO', 'PD', 'PS', 'I'].map(passportTypeLabel)).toEqual([
      'Phổ thông',
      'Phổ thông',
      'Ngoại giao',
      'Công vụ',
      '',
    ]);
  });
});
