export interface VisaPriceInput {
  name: string;
  region: string;
  unitPrice: number;
  currencyCode: 'USD' | 'VND';
  validFrom: string;
  validUntil: string | null;
}
export interface VisaPrice extends VisaPriceInput {
  id: number;
  status: 'DRAFT' | 'PENDING' | 'RETURNED' | 'APPROVED';
  revision: number;
  createdBy: number;
  createdByName: string;
  approvedBy: number | null;
  approvedByName: string;
  reviewNote: string | null;
  submittedAt: string | null;
  reviewedAt: string | null;
  events?: { id: number; actorName: string; event: string; note: string; createdAt: string }[];
}
export const visaStatusLabels = {
  DRAFT: 'Nháp',
  PENDING: 'Chờ duyệt',
  RETURNED: 'Trả lại',
  APPROVED: 'Đã duyệt',
};
