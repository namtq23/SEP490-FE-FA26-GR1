import { profileIssues } from './evisa-schema';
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
/** Thông điệp lỗi của hồ sơ (dùng khi nhập Excel). Luật đầy đủ, gắn theo từng ô: `evisa-schema.ts`. */
export function profileProblems(p: EvisaProfile) {
  return profileIssues(p).map((issue) => issue.message);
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
