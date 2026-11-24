export const emptyProfile = {
  dateOfBirth: '',
  sex: '',
  surname: '',
  givenNames: '',
  otherNames: '',
  birthPlace: '',
  previousNationality: '',
  religion: '',
  nationalIdNumber: '',
  passportNumber: '',
  passportType: '',
  passportIssuedOn: '',
  passportExpiresOn: '',
  passportIssuingAuthority: '',
  registrationEmail: '',
  contactPhone: '',
  permanentAddress: '',
  contactAddress: '',
  emergencyName: '',
  emergencyPhone: '',
  emergencyRelationship: '',
  emergencyAddress: '',
  occupation: '',
  employerName: '',
  position: '',
  employerAddress: '',
  employerPhone: '',
  visaEntryType: '',
  visaValidFrom: '',
  visaValidUntil: '',
  entryDate: '',
  exitDate: '',
  purposeOfEntry: '',
  entryCheckpoint: '',
  exitCheckpoint: '',
  temporaryAddress: '',
  temporaryProvince: '',
  vietnamPhone: '',
  hostName: '',
  hostAddress: '',
  hostPhone: '',
  intendedExpenseUsd: '',
  expensePayer: '',
  insurance: '',
  insuranceNote: '',
  accompanyingChildrenNote: '',
  additionalDeclarations: '',
  preferredLanguage: '',
  arrivalFlight: '',
  arrivalTime: '',
  departureFlight: '',
  departureTime: '',
  pickupPoint: '',
  roomPreference: '',
  roomingWith: '',
  mealPreference: '',
  foodAllergies: '',
  mobilityNeeds: '',
  careNotes: '',
  accompanyingGuest: '',
  tourNotes: '',
  verification: '',
  portraitDocumentId: null as number | null,
  passportDocumentId: null as number | null,
};
export type EvisaProfile = typeof emptyProfile;
export function profileProblems(p: EvisaProfile) {
  const errors: string[] = [];
  if (p.dateOfBirth && p.dateOfBirth > new Date().toISOString().slice(0, 10))
    errors.push('Ngày sinh không được ở tương lai');
  if (p.dateOfBirth && p.passportIssuedOn && p.passportIssuedOn < p.dateOfBirth)
    errors.push('Ngày cấp hộ chiếu không được trước ngày sinh');
  if (p.passportIssuedOn && p.passportExpiresOn && p.passportExpiresOn <= p.passportIssuedOn)
    errors.push('Ngày hết hạn hộ chiếu phải sau ngày cấp');
  if (p.visaValidFrom && p.visaValidUntil && p.visaValidUntil < p.visaValidFrom)
    errors.push('Hiệu lực visa đến phải từ ngày bắt đầu trở đi');
  if (p.entryDate && p.exitDate && p.exitDate < p.entryDate)
    errors.push('Ngày xuất cảnh không được trước ngày nhập cảnh');
  if (p.entryDate && p.visaValidFrom && p.entryDate < p.visaValidFrom)
    errors.push('Ngày nhập cảnh phải nằm trong hiệu lực visa đề nghị');
  if (p.exitDate && p.visaValidUntil && p.exitDate > p.visaValidUntil)
    errors.push('Ngày xuất cảnh phải nằm trong hiệu lực visa đề nghị');
  if (p.exitDate && p.passportExpiresOn && p.exitDate > p.passportExpiresOn)
    errors.push('Hộ chiếu hết hạn trước ngày xuất cảnh dự kiến');
  if (p.portraitDocumentId && p.portraitDocumentId === p.passportDocumentId)
    errors.push('Chọn hai tệp riêng cho chân dung và hộ chiếu');
  return errors;
}
export function normalizeProfile(profile?: Partial<EvisaProfile>) {
  return { ...emptyProfile, ...profile };
}
export function profileFromForm(f: FormData): EvisaProfile {
  return Object.fromEntries(
    Object.keys(emptyProfile).map((key) => [
      key,
      key.endsWith('DocumentId') ? Number(f.get(key)) || null : String(f.get(key) ?? ''),
    ]),
  ) as EvisaProfile;
}
