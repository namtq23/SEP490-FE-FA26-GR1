import { describe, it, expect } from 'vitest';
import { normalizeProfile, profileFromForm, profileProblems } from './guest-profile';
describe('Evisa profile form', () => {
  it('preserves existing basic records and fills missing optional fields safely', () => {
    expect(normalizeProfile({ passportNumber: '000123' })).toMatchObject({
      passportNumber: '000123',
      registrationEmail: '',
      portraitDocumentId: null,
    });
  });
  it('collects all extended fields and typed photo references', () => {
    const f = new FormData();
    f.set('passportNumber', '000123');
    f.set('registrationEmail', 'visa@example.invalid');
    f.set('entryCheckpoint', 'Noi Bai');
    f.set('portraitDocumentId', '17');
    f.set('verification', 'CHECKED');
    expect(profileFromForm(f)).toMatchObject({
      passportNumber: '000123',
      registrationEmail: 'visa@example.invalid',
      entryCheckpoint: 'Noi Bai',
      portraitDocumentId: 17,
      passportDocumentId: null,
      verification: 'CHECKED',
    });
  });
  it('detects travel dates outside requested validity and conflicting images', () => {
    expect(
      profileProblems({
        ...normalizeProfile(),
        visaValidFrom: '2026-12-10',
        entryDate: '2026-12-09',
        portraitDocumentId: 1,
        passportDocumentId: 1,
      }),
    ).toHaveLength(2);
  });
});
