import type { EvisaProfile } from './guest-profile';
import type { DatalistKind } from './evisa-options';
export type EvisaField = {
  key: Exclude<keyof EvisaProfile, 'portraitDocumentId' | 'passportDocumentId'>;
  label: string;
  type?: 'date' | 'email' | 'tel' | 'number' | 'textarea';
  options?: [string, string][];
};
export const evisaSections: { title: string; open?: boolean; fields: EvisaField[] }[] = [
  {
    title: 'Thông tin phục vụ tour',
    fields: [
      { key: 'preferredLanguage', label: 'Ngôn ngữ giao tiếp' },
      { key: 'arrivalFlight', label: 'Chuyến bay đến' },
      { key: 'arrivalTime', label: 'Ngày giờ đến (giờ địa phương)' },
      { key: 'departureFlight', label: 'Chuyến bay về' },
      { key: 'departureTime', label: 'Ngày giờ về (giờ địa phương)' },
      { key: 'pickupPoint', label: 'Điểm đón / trả khách', type: 'textarea' },
      { key: 'roomPreference', label: 'Yêu cầu phòng / giường' },
      { key: 'roomingWith', label: 'Ở cùng phòng với' },
      { key: 'mealPreference', label: 'Chế độ ăn / yêu cầu bữa ăn' },
      { key: 'foodAllergies', label: 'Dị ứng thực phẩm cần lưu ý', type: 'textarea' },
      { key: 'mobilityNeeds', label: 'Nhu cầu hỗ trợ di chuyển', type: 'textarea' },
      { key: 'careNotes', label: 'Lưu ý chăm sóc do khách cung cấp', type: 'textarea' },
      { key: 'accompanyingGuest', label: 'Người đi cùng / người giám hộ' },
      { key: 'tourNotes', label: 'Yêu cầu khác khi đi tour', type: 'textarea' },
    ],
  },
  {
    title: 'Thông tin cá nhân',
    open: true,
    fields: [
      { key: 'surname', label: 'Họ trên hộ chiếu (Surname)' },
      { key: 'givenNames', label: 'Tên đệm và tên (Given names)' },
      { key: 'dateOfBirth', label: 'Ngày sinh', type: 'date' },
      {
        key: 'sex',
        label: 'Giới tính',
        options: [
          ['M', 'Nam'],
          ['F', 'Nữ'],
          ['X', 'Khác'],
        ],
      },
      { key: 'birthPlace', label: 'Nơi sinh' },
      { key: 'otherNames', label: 'Tên khác / tên từng dùng (nếu có)' },
      { key: 'previousNationality', label: 'Quốc tịch trước đây (nếu có)' },
      { key: 'religion', label: 'Tôn giáo (nếu cần khai)' },
      { key: 'nationalIdNumber', label: 'Số định danh cá nhân (nếu có)' },
    ],
  },
  {
    title: 'Hộ chiếu',
    open: true,
    fields: [
      { key: 'passportType', label: 'Loại hộ chiếu' },
      { key: 'passportNumber', label: 'Số hộ chiếu' },
      { key: 'passportIssuedOn', label: 'Ngày cấp hộ chiếu', type: 'date' },
      { key: 'passportExpiresOn', label: 'Ngày hết hạn hộ chiếu', type: 'date' },
      { key: 'passportIssuingAuthority', label: 'Cơ quan / nơi cấp hộ chiếu' },
    ],
  },
  {
    title: 'Thông tin liên hệ',
    fields: [
      { key: 'registrationEmail', label: 'Email đăng ký hồ sơ e-visa', type: 'email' },
      { key: 'contactPhone', label: 'Điện thoại liên hệ', type: 'tel' },
      { key: 'permanentAddress', label: 'Địa chỉ thường trú ở nước ngoài', type: 'textarea' },
      { key: 'contactAddress', label: 'Địa chỉ liên hệ (nếu khác)', type: 'textarea' },
      { key: 'emergencyName', label: 'Người liên hệ khẩn cấp' },
      { key: 'emergencyRelationship', label: 'Quan hệ với khách' },
      { key: 'emergencyPhone', label: 'Điện thoại khẩn cấp', type: 'tel' },
      { key: 'emergencyAddress', label: 'Địa chỉ liên hệ khẩn cấp', type: 'textarea' },
    ],
  },
  {
    title: 'Visa và chuyến đi',
    open: true,
    fields: [
      {
        key: 'visaEntryType',
        label: 'Số lần nhập cảnh',
        options: [
          ['SINGLE', 'Một lần'],
          ['MULTIPLE', 'Nhiều lần'],
        ],
      },
      { key: 'purposeOfEntry', label: 'Mục đích nhập cảnh' },
      { key: 'visaValidFrom', label: 'Đề nghị visa có hiệu lực từ', type: 'date' },
      { key: 'visaValidUntil', label: 'Đề nghị visa có hiệu lực đến', type: 'date' },
      { key: 'entryDate', label: 'Ngày nhập cảnh dự kiến', type: 'date' },
      { key: 'exitDate', label: 'Ngày xuất cảnh dự kiến', type: 'date' },
      { key: 'entryCheckpoint', label: 'Cửa khẩu nhập cảnh' },
      { key: 'exitCheckpoint', label: 'Cửa khẩu xuất cảnh' },
      { key: 'temporaryProvince', label: 'Tỉnh / thành phố lưu trú tại Việt Nam' },
      { key: 'vietnamPhone', label: 'Số điện thoại tại Việt Nam (nếu có)', type: 'tel' },
      { key: 'temporaryAddress', label: 'Địa chỉ lưu trú dự kiến / khách sạn', type: 'textarea' },
      { key: 'hostName', label: 'Cơ quan / tổ chức / cá nhân đón tiếp (nếu có)' },
      { key: 'hostPhone', label: 'Điện thoại bên đón tiếp', type: 'tel' },
      { key: 'hostAddress', label: 'Địa chỉ bên đón tiếp', type: 'textarea' },
    ],
  },
  {
    title: 'Nghề nghiệp và thông tin bổ sung',
    fields: [
      { key: 'occupation', label: 'Nghề nghiệp' },
      { key: 'employerName', label: 'Công ty / cơ quan / trường học' },
      { key: 'position', label: 'Chức vụ / chương trình học' },
      { key: 'employerPhone', label: 'Điện thoại nơi làm việc / học tập', type: 'tel' },
      { key: 'employerAddress', label: 'Địa chỉ nơi làm việc / học tập', type: 'textarea' },
      { key: 'intendedExpenseUsd', label: 'Chi phí dự kiến (USD)', type: 'number' },
      { key: 'expensePayer', label: 'Người / đơn vị chi trả' },
      {
        key: 'insurance',
        label: 'Bảo hiểm chuyến đi',
        options: [
          ['YES', 'Có'],
          ['NO', 'Không'],
        ],
      },
      { key: 'insuranceNote', label: 'Thông tin bảo hiểm', type: 'textarea' },
      {
        key: 'accompanyingChildrenNote',
        label: 'Trẻ em đi cùng / thông tin cần khai thêm (nếu có)',
        type: 'textarea',
      },
      {
        key: 'additionalDeclarations',
        label: 'Khai báo bổ sung theo trường hợp của khách',
        type: 'textarea',
      },
    ],
  },
];

/*
 * Các bước nhập (stepper). Nhãn và thứ tự `evisaSections` ở trên giữ nguyên vì cột Excel nhập/xuất dùng chung;
 * phần dưới chỉ xếp lại trường theo bước, đánh dấu bắt buộc và kiểu ô.
 */
export type ProfileKey = keyof EvisaProfile;
/** Trường của khách ngoài `profile` (họ tên, quốc tịch) đi chung danh sách với trường hồ sơ. */
export type StepFieldKey = ProfileKey | 'fullName' | 'nationality';
export type EvisaStepId = 'passport' | 'personal' | 'trip' | 'contact' | 'tour' | 'review';
export interface EvisaStep {
  id: EvisaStepId;
  title: string;
  hint: string;
  /** Trường chính, luôn hiện. */
  fields: StepFieldKey[];
  /** Trường tuỳ chọn, gom vào khung "Thông tin thêm". */
  extra?: ProfileKey[];
  optional?: boolean;
}
export const evisaSteps: EvisaStep[] = [
  {
    id: 'passport',
    title: 'Hộ chiếu',
    hint: 'Nhập đúng như trang thông tin hộ chiếu, chữ Latin không dấu.',
    fields: [
      'fullName',
      'nationality',
      'surname',
      'givenNames',
      'passportType',
      'passportNumber',
      'passportIssuedOn',
      'passportExpiresOn',
      'passportIssuingAuthority',
      'passportDocumentId',
    ],
  },
  {
    id: 'personal',
    title: 'Cá nhân',
    hint: 'Ngày sinh, nơi sinh và ảnh chân dung nền trắng.',
    fields: ['dateOfBirth', 'sex', 'birthPlace', 'portraitDocumentId'],
    extra: [
      'otherNames',
      'previousNationality',
      'religion',
      'nationalIdNumber',
      'occupation',
      'employerName',
      'position',
      'employerPhone',
      'employerAddress',
      'intendedExpenseUsd',
      'expensePayer',
      'insurance',
      'insuranceNote',
      'accompanyingChildrenNote',
      'additionalDeclarations',
    ],
  },
  {
    id: 'trip',
    title: 'Visa & chuyến đi',
    hint: 'Thường giống nhau cho cả đoàn — điền sẵn theo khách trước hoặc ngày đi của đoàn.',
    fields: [
      'visaEntryType',
      'purposeOfEntry',
      'visaValidFrom',
      'visaValidUntil',
      'entryDate',
      'exitDate',
      'entryCheckpoint',
      'exitCheckpoint',
      'temporaryProvince',
      'temporaryAddress',
    ],
    extra: ['vietnamPhone', 'hostName', 'hostPhone', 'hostAddress'],
  },
  {
    id: 'contact',
    title: 'Liên hệ',
    hint: 'Email nhận kết quả e-visa và địa chỉ thường trú ở nước ngoài.',
    fields: ['registrationEmail', 'contactPhone', 'permanentAddress'],
    extra: ['contactAddress', 'emergencyName', 'emergencyRelationship', 'emergencyPhone', 'emergencyAddress'],
  },
  {
    id: 'tour',
    title: 'Phục vụ tour',
    hint: 'Không cần cho e-visa — dùng cho điều hành, có thể bổ sung sau.',
    optional: true,
    fields: [
      'preferredLanguage',
      'arrivalFlight',
      'arrivalTime',
      'departureFlight',
      'departureTime',
      'roomPreference',
      'roomingWith',
      'mealPreference',
      'accompanyingGuest',
      'pickupPoint',
      'foodAllergies',
      'mobilityNeeds',
      'careNotes',
      'tourNotes',
    ],
  },
  {
    id: 'review',
    title: 'Kiểm tra & lưu',
    hint: 'Xem lại, đối chiếu với hộ chiếu gốc rồi lưu.',
    fields: ['verification'],
  },
];

/** Khớp `required` ở BE `evisa-profile.service.ts` (+ họ tên, quốc tịch) — sửa một bên thì sửa cả hai. */
export const evisaRequiredKeys: StepFieldKey[] = [
  'fullName',
  'nationality',
  'surname',
  'dateOfBirth',
  'sex',
  'birthPlace',
  'passportNumber',
  'passportType',
  'passportIssuedOn',
  'passportExpiresOn',
  'passportIssuingAuthority',
  'registrationEmail',
  'permanentAddress',
  'visaEntryType',
  'visaValidFrom',
  'visaValidUntil',
  'entryDate',
  'exitDate',
  'purposeOfEntry',
  'entryCheckpoint',
  'exitCheckpoint',
  'temporaryAddress',
  'temporaryProvince',
  'portraitDocumentId',
  'passportDocumentId',
  'verification',
];
export const evisaRequired = new Set<StepFieldKey>(evisaRequiredKeys);
export const evisaRequiredCount = evisaRequiredKeys.length;

/** Cách vẽ ô, ngoài kiểu có sẵn trong `evisaSections`. */
export type FieldKind = 'latin' | 'country' | 'passportNo' | 'datetime' | DatalistKind;
const kinds: Partial<Record<StepFieldKey, FieldKind>> = {
  fullName: 'latin',
  surname: 'latin',
  givenNames: 'latin',
  nationality: 'country',
  previousNationality: 'country',
  passportNumber: 'passportNo',
  passportType: 'passportType',
  purposeOfEntry: 'purpose',
  entryCheckpoint: 'checkpoint',
  exitCheckpoint: 'checkpoint',
  temporaryProvince: 'province',
  arrivalTime: 'datetime',
  departureTime: 'datetime',
};
const outsideSections: Partial<Record<StepFieldKey, string>> = {
  fullName: 'Họ tên trên hộ chiếu (Latin)',
  nationality: 'Quốc tịch',
  portraitDocumentId: 'Ảnh chân dung',
  passportDocumentId: 'Ảnh trang thông tin hộ chiếu',
  verification: 'Đối chiếu hồ sơ gốc',
};
const hints: Partial<Record<StepFieldKey, string>> = {
  fullName: 'Viết hoa không dấu như trên hộ chiếu, vd ZHANG WEI. Tên Hán tự ghi ở "Tên khác".',
  surname: 'Họ theo hộ chiếu, vd ZHANG.',
  givenNames: 'Tên đệm và tên, vd WEI.',
  otherNames: 'Có thể ghi tên Hán tự, vd 张伟.',
  passportNumber: 'Chữ in hoa và số, không dấu cách.',
  passportExpiresOn: 'Còn hạn ít nhất 6 tháng tính từ ngày nhập cảnh.',
  visaValidUntil: 'E-visa tối đa 90 ngày.',
};
export interface StepField {
  key: StepFieldKey;
  label: string;
  type?: EvisaField['type'];
  options?: [string, string][];
  kind?: FieldKind;
  required: boolean;
  hint?: string;
}
const sectionFields = new Map<string, EvisaField>(
  evisaSections.flatMap((s) => s.fields.map((f) => [f.key, f] as const)),
);
export function stepField(key: StepFieldKey): StepField {
  const base = sectionFields.get(key) ?? { label: outsideSections[key] ?? key };
  return {
    label: base.label,
    type: 'type' in base ? base.type : undefined,
    options: 'options' in base ? base.options : undefined,
    key,
    kind: kinds[key],
    required: evisaRequired.has(key),
    hint: hints[key],
  };
}
export const stepOf = (key: string): EvisaStepId =>
  evisaSteps.find((s) => s.fields.includes(key as StepFieldKey) || s.extra?.includes(key as ProfileKey))
    ?.id ?? 'review';
