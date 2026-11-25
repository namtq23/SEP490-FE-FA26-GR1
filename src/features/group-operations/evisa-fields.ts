import type { EvisaProfile } from './guest-profile';
export type EvisaField = {
  key: Exclude<keyof EvisaProfile, 'portraitDocumentId' | 'passportDocumentId'>;
  label: string;
  type?: 'date' | 'email' | 'tel' | 'number' | 'textarea';
  options?: [string, string][];
};
/** Số mục BE bắt buộc cho e-visa (`evisa-profile.service.ts`: 24 mục hồ sơ + họ tên + quốc tịch). */
export const evisaRequiredCount = 26;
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
