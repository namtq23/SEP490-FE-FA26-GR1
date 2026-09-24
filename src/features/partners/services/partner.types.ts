import type { Id, Paginated, ListQuery } from '@/types/common';
export type { Id };

export type PartnerType = 'restaurant' | 'transport' | 'attraction' | 'hotel' | 'guide' | 'other';
export type PartnerTier = 'strategic' | 'preferred' | 'standard' | 'potential';
export type ContractStatus = 'active' | 'expiring_soon' | 'expired' | 'draft';
export type PaymentTerms = 'prepaid' | 'credit_7d' | 'credit_15d' | 'credit_30d' | 'monthly';
export type ServiceItemUnit = 'pax' | 'vehicle_trip' | 'ticket' | 'day_tour' | 'night' | 'service';

export interface ServiceItem extends Record<string, unknown> {
  id: Id;
  partnerId: Id;
  code: string;
  name: string;
  category: string;
  unit: string;
  publicPrice: number;
  netPrice: number;
  minPax?: number;
  focPolicy?: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PartnerContractDetail extends Record<string, unknown> {
  contractCode: string;
  signedDate: string;
  validFrom: string;
  validTo: string;
  status: ContractStatus;
  fileName?: string;
  fileSize?: string;
  termsSummary?: string;
  depositRequirement?: string;
  cancellationPolicy?: string;
}

export interface PartnerTourHistory extends Record<string, unknown> {
  id: Id;
  tourCode: string;
  tourName: string;
  date: string;
  paxCount: number;
  totalAmount: number;
  leaderFeedback?: string;
  qualityRating: number;
}

export interface PartnerSummary extends Record<string, unknown> {
  id: Id;
  code: string;
  name: string;
  shortName: string;
  serviceType: PartnerType;
  tier: PartnerTier;
  rating: number;
  area: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  taxCode: string;
  contractCode: string;
  contractValidFrom: string;
  contractValidTo: string;
  contractStatus: ContractStatus;
  paymentTerms: PaymentTerms;
  commissionPercent: number;
  creditLimit: number;
  totalServices: number;
  isActive: boolean;
}

export interface PartnerDetail extends PartnerSummary {
  website?: string;
  bankAccount?: string;
  bankName?: string;
  description: string;
  services: ServiceItem[];
  contract: PartnerContractDetail;
  history: PartnerTourHistory[];
}

export interface PartnerOverviewStats {
  totalPartners: number;
  activePartners: number;
  restaurantCount: number;
  transportCount: number;
  attractionCount: number;
  hotelCount: number;
  guideCount: number;
  strategicCount: number;
  expiringContractsCount: number;
}

export interface PartnerQuery extends ListQuery {
  serviceType?: PartnerType | 'all';
  area?: string | 'all';
  tier?: PartnerTier | 'all';
  contractStatus?: ContractStatus | 'all';
  status?: 'active' | 'inactive' | 'all';
}

export interface CreatePartnerInput {
  name: string;
  shortName?: string;
  serviceType: PartnerType;
  tier?: PartnerTier;
  area: string;
  address: string;
  contactPerson: string;
  contactPhone: string;
  contactEmail: string;
  taxCode?: string;
  contractCode: string;
  contractValidFrom: string;
  contractValidTo: string;
  paymentTerms?: PaymentTerms;
  commissionPercent?: number;
  creditLimit?: number;
  website?: string;
  description?: string;
  cancellationPolicy?: string;
  depositRequirement?: string;
}

export interface UpdatePartnerInput extends Partial<CreatePartnerInput> {
  id: Id;
  isActive?: boolean;
}

export interface CreateServiceItemInput {
  partnerId: Id;
  code: string;
  name: string;
  category?: string;
  unit: string;
  publicPrice: number;
  netPrice: number;
  minPax?: number;
  focPolicy?: string;
  description?: string;
}

export interface UpdateServiceItemInput extends Partial<CreateServiceItemInput> {
  id: Id;
  isActive?: boolean;
}

export interface PartnerService {
  getPartners(query?: PartnerQuery): Promise<Paginated<PartnerSummary>>;
  getPartnerStats(): Promise<PartnerOverviewStats>;
  getPartnerDetail(id: Id): Promise<PartnerDetail>;
  createPartner(input: CreatePartnerInput): Promise<PartnerDetail>;
  updatePartner(input: UpdatePartnerInput): Promise<PartnerDetail>;
  togglePartnerStatus(id: Id): Promise<{ id: Id; isActive: boolean }>;
  deletePartner(id: Id): Promise<{ success: boolean }>;
  createServiceItem(input: CreateServiceItemInput): Promise<ServiceItem>;
  updateServiceItem(input: UpdateServiceItemInput): Promise<ServiceItem>;
  deleteServiceItem(partnerId: Id, serviceId: Id): Promise<{ success: boolean }>;
  toggleServiceItemStatus(partnerId: Id, serviceId: Id): Promise<{ id: Id; isActive: boolean }>;
}
