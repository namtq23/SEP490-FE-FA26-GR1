import { httpClient } from '@/lib/http-client';

/** Người được người tạo cấp quyền cùng sửa báo giá (theo mã báo giá — mọi phiên bản; không gồm đoàn). */
export interface QuotationCollaborator {
  userId: number;
  employeeCode: string;
  fullName: string;
  grantedAt: string;
}

export type CollaboratorCandidate = Omit<QuotationCollaborator, 'grantedAt'>;

const path = (id: string) => `/quotations/${encodeURIComponent(id)}/collaborators`;

export const listQuotationCollaborators = (id: string) => httpClient.get<QuotationCollaborator[]>(path(id));

/** Thay toàn bộ danh sách; [] = thu hồi hết. Chỉ người tạo gọi được. */
export const setQuotationCollaborators = (id: string, userIds: number[]) =>
  httpClient.put<QuotationCollaborator[]>(path(id), { userIds });

/** Seller có quyền quản lý báo giá (trừ chính mình) để chọn cấp quyền. */
export const listCollaboratorCandidates = () =>
  httpClient.get<CollaboratorCandidate[]>('/quotation-collaborator-candidates');
