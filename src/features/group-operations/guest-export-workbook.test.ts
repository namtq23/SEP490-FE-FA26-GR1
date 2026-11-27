// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { writeZip, readZip } from '@/lib/xlsx';

/** Base64 không cần Buffer (tsconfig app không nạp kiểu Node); chia khúc để không tràn tham số. */
function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
import type { Guest } from './types';

vi.mock('@/lib/http-client', () => ({ httpClient: { get: vi.fn() } }));

const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/package/2006/relationships';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';

function buildTemplateZip() {
  return writeZip([
    {
      name: '[Content_Types].xml',
      content: `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>`,
    },
    {
      name: 'xl/workbook.xml',
      content: `<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets><sheet name="KHACH" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    },
    {
      name: 'xl/_rels/workbook.xml.rels',
      content: `<Relationships xmlns="${REL}"><Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/></Relationships>`,
    },
    {
      name: 'xl/worksheets/sheet1.xml',
      content: `<worksheet xmlns="${MAIN}"><dimension ref="A1:K2"/><sheetData><row r="1" ht="20"><c r="A1" s="0" t="inlineStr"><is><t>Header</t></is></c></row><row r="2" ht="100"><c r="A2" s="1" t="inlineStr"><is><t>proto</t></is></c><c r="B2" s="1" t="inlineStr"><is><t>proto</t></is></c></row></sheetData></worksheet>`,
    },
  ]);
}

function base() {
  // Guest with no attached document ids: exercises the no-image happy path.
  return {
    id: 1,
    fullName: 'NGUYEN VAN A',
    nationality: 'VN',
    needsVisa: true,
    documentNote: 'note',
    visaStatus: 'READY',
    profile: { passportNumber: '123', dateOfBirth: '2000-01-01' },
  } satisfies Guest;
}

describe('exportGuestWorkbook', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(async () => {
    vi.resetModules();
    fetchMock = vi.fn(async () => {
      const blob = buildTemplateZip();
      return { ok: true, arrayBuffer: () => blob.arrayBuffer() } as unknown as Response;
    });
    vi.stubGlobal('fetch', fetchMock);
    const { httpClient } = await import('@/lib/http-client');
    (httpClient.get as ReturnType<typeof vi.fn>).mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('throws a Vietnamese error when the template fetch fails', async () => {
    fetchMock.mockResolvedValueOnce({ ok: false } as unknown as Response);
    const { exportGuestWorkbook } = await import('./guest-export');
    await expect(exportGuestWorkbook(1, [base()])).rejects.toThrow('Không tải được mẫu xuất Excel');
  });

  it('builds a workbook blob with one inline-string row per guest and no drawing when no photos attached', async () => {
    const { exportGuestWorkbook } = await import('./guest-export');
    const blob = await exportGuestWorkbook(1, [base()]);
    expect(blob.size).toBeGreaterThan(0);
    const files = await readZip(await blob.arrayBuffer());
    expect(files.has('xl/drawings/guest-images.xml')).toBe(false);
    const sheet = new TextDecoder().decode(files.get('xl/worksheets/sheet1.xml')!);
    expect(sheet).toContain('NGUYEN VAN A');
    // The original prototype row (originally row 2) was replaced by the guest row;
    // only the header row plus one guest row remain.
    expect(sheet.match(/<row /g)).toHaveLength(2);
  });

  it('serializes multiple guests into sequential rows preserving order', async () => {
    const { exportGuestWorkbook } = await import('./guest-export');
    const guests = [
      base(),
      { ...base(), id: 2, fullName: 'TRAN THI B', documentNote: '=FORMULA(x)\u0007<tag>' },
    ];
    const blob = await exportGuestWorkbook(1, guests);
    const files = await readZip(await blob.arrayBuffer());
    const sheet = new TextDecoder().decode(files.get('xl/worksheets/sheet1.xml')!);
    expect(sheet.indexOf('NGUYEN VAN A')).toBeLessThan(sheet.indexOf('TRAN THI B'));
    // Control characters are stripped from exported text; formula-looking text stays literal
    // (XML-escaped by the serializer, not interpreted as an Excel formula).
    expect(sheet).toContain('=FORMULA(x)&lt;tag&gt;');
    expect(sheet).not.toContain('\u0007');
  });

  it('embeds an attached passport/portrait photo as a drawing anchor', async () => {
    const { httpClient } = await import('@/lib/http-client');
    const bytes = new Uint8Array(16).fill(1);
    const contentBase64 = toBase64(bytes);
    (httpClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      mimeType: 'image/jpeg',
      contentBase64,
    });
    const { exportGuestWorkbook } = await import('./guest-export');
    const guest = { ...base(), profile: { ...base().profile, passportDocumentId: 42 } };
    const blob = await exportGuestWorkbook(7, [guest]);
    const files = await readZip(await blob.arrayBuffer());
    expect(files.has('xl/drawings/guest-images.xml')).toBe(true);
    expect(files.has('xl/media/guest-1.jpg')).toBe(true);
    expect(httpClient.get).toHaveBeenCalledWith('/group-operations/7/documents/42');
    const types = new TextDecoder().decode(files.get('[Content_Types].xml')!);
    expect(types).toContain('guest-images.xml');
  });

  it('reuses a cached image fetch when the same document id appears twice on a guest', async () => {
    const { httpClient } = await import('@/lib/http-client');
    const bytes = new Uint8Array(16).fill(2);
    (httpClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      mimeType: 'image/png',
      contentBase64: toBase64(bytes),
    });
    const { exportGuestWorkbook } = await import('./guest-export');
    const guest = {
      ...base(),
      profile: { ...base().profile, passportDocumentId: 9, portraitDocumentId: 9 },
    };
    await exportGuestWorkbook(1, [guest]);
    expect(httpClient.get).toHaveBeenCalledTimes(1);
  });

  it('rejects when the fetched document has an unsupported mime type', async () => {
    const { httpClient } = await import('@/lib/http-client');
    (httpClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      mimeType: 'application/pdf',
      contentBase64: 'AAAA',
    });
    const { exportGuestWorkbook } = await import('./guest-export');
    const guest = { ...base(), profile: { ...base().profile, passportDocumentId: 5 } };
    await expect(exportGuestWorkbook(1, [guest])).rejects.toThrow('không hợp lệ');
  });

  it('rejects a single photo that exceeds the 2 MB per-image limit', async () => {
    const { httpClient } = await import('@/lib/http-client');
    const bytes = new Uint8Array(2097152 + 1).fill(7);
    (httpClient.get as ReturnType<typeof vi.fn>).mockResolvedValue({
      mimeType: 'image/jpeg',
      contentBase64: toBase64(bytes),
    });
    const { exportGuestWorkbook } = await import('./guest-export');
    const guest = { ...base(), profile: { ...base().profile, passportDocumentId: 5 } };
    await expect(exportGuestWorkbook(1, [guest])).rejects.toThrow('12 MB');
  });
});
