import { evisaSections } from './evisa-fields';
const basicKeys = new Set(['dateOfBirth', 'sex', 'passportNumber', 'passportIssuedOn', 'passportExpiresOn']);
export const guestExtraFields = evisaSections.flatMap((section) =>
  section.fields
    .filter((field) => !basicKeys.has(field.key))
    .map((field) => ({ ...field, section: section.title })),
);
