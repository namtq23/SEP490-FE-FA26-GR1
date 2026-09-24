import type { Id, Paginated } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import type {
  PartnerService,
  PartnerQuery,
  PartnerSummary,
  PartnerDetail,
  PartnerOverviewStats,
  CreatePartnerInput,
  UpdatePartnerInput,
  CreateServiceItemInput,
  UpdateServiceItemInput,
  ServiceItem,
} from './partner.types';
import { partnerFixtures } from '../mocks/partners.fixture';

const delay = (ms = MOCK_DELAY_MS) => new Promise((r) => setTimeout(r, ms));

// Khởi tạo bản sao in-memory dữ liệu
const db: PartnerDetail[] = JSON.parse(JSON.stringify(partnerFixtures));

export const partnerMockService: PartnerService = {
  async getPartners(query: PartnerQuery = {}): Promise<Paginated<PartnerSummary>> {
    await delay();
    const {
      page = 1,
      pageSize = 10,
      search = '',
      serviceType = 'all',
      area = 'all',
      tier = 'all',
      contractStatus = 'all',
      status = 'all',
    } = query;

    let filtered = [...db];

    if (search.trim()) {
      const q = search.toLowerCase().trim();
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.shortName.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          p.area.toLowerCase().includes(q) ||
          p.contactPerson.toLowerCase().includes(q) ||
          p.contactPhone.includes(q) ||
          p.taxCode.includes(q)
      );
    }

    if (serviceType && serviceType !== 'all') {
      filtered = filtered.filter((p) => p.serviceType === serviceType);
    }

    if (area && area !== 'all') {
      filtered = filtered.filter((p) => p.area.toLowerCase() === area.toLowerCase());
    }

    if (tier && tier !== 'all') {
      filtered = filtered.filter((p) => p.tier === tier);
    }

    if (contractStatus && contractStatus !== 'all') {
      filtered = filtered.filter((p) => p.contractStatus === contractStatus);
    }

    if (status && status !== 'all') {
      const isActiveBool = status === 'active';
      filtered = filtered.filter((p) => p.isActive === isActiveBool);
    }

    const total = filtered.length;
    const startIndex = (page - 1) * pageSize;
    const items = filtered.slice(startIndex, startIndex + pageSize).map((p) => {
      // Map về PartnerSummary
      const {
        id,
        code,
        name,
        shortName,
        serviceType: sType,
        tier: pTier,
        rating,
        area: pArea,
        address,
        contactPerson,
        contactPhone,
        contactEmail,
        taxCode,
        contractCode,
        contractValidFrom,
        contractValidTo,
        contractStatus: cStatus,
        paymentTerms,
        commissionPercent,
        creditLimit,
        totalServices,
        isActive,
      } = p;
      return {
        id,
        code,
        name,
        shortName,
        serviceType: sType,
        tier: pTier,
        rating,
        area: pArea,
        address,
        contactPerson,
        contactPhone,
        contactEmail,
        taxCode,
        contractCode,
        contractValidFrom,
        contractValidTo,
        contractStatus: cStatus,
        paymentTerms,
        commissionPercent,
        creditLimit,
        totalServices: p.services?.length ?? totalServices,
        isActive,
      };
    });

    return {
      items,
      total,
      page,
      pageSize,
    };
  },

  async getPartnerStats(): Promise<PartnerOverviewStats> {
    await delay(120);
    const totalPartners = db.length;
    const activePartners = db.filter((p) => p.isActive).length;
    const restaurantCount = db.filter((p) => p.serviceType === 'restaurant').length;
    const transportCount = db.filter((p) => p.serviceType === 'transport').length;
    const attractionCount = db.filter((p) => p.serviceType === 'attraction').length;
    const hotelCount = db.filter((p) => p.serviceType === 'hotel').length;
    const guideCount = db.filter((p) => p.serviceType === 'guide').length;
    const strategicCount = db.filter((p) => p.tier === 'strategic').length;
    const expiringContractsCount = db.filter((p) => p.contractStatus === 'expiring_soon').length;

    return {
      totalPartners,
      activePartners,
      restaurantCount,
      transportCount,
      attractionCount,
      hotelCount,
      guideCount,
      strategicCount,
      expiringContractsCount,
    };
  },

  async getPartnerDetail(id: Id): Promise<PartnerDetail> {
    await delay();
    const partner = db.find((p) => String(p.id) === String(id));
    if (!partner) {
      throw new Error(`Không tìm thấy đối tác với mã ${id}`);
    }
    return JSON.parse(JSON.stringify(partner));
  },

  async createPartner(input: CreatePartnerInput): Promise<PartnerDetail> {
    await delay();
    const newId = `p-${Date.now()}`;
    const code = `PTN-${input.serviceType.substring(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const newPartner: PartnerDetail = {
      id: newId,
      code,
      name: input.name,
      shortName: input.shortName || input.name,
      serviceType: input.serviceType,
      tier: input.tier || 'standard',
      rating: 5.0,
      area: input.area,
      address: input.address,
      contactPerson: input.contactPerson,
      contactPhone: input.contactPhone,
      contactEmail: input.contactEmail,
      taxCode: input.taxCode || 'Đang cập nhật',
      contractCode: input.contractCode,
      contractValidFrom: input.contractValidFrom,
      contractValidTo: input.contractValidTo,
      contractStatus: 'active',
      paymentTerms: input.paymentTerms || 'credit_30d',
      commissionPercent: input.commissionPercent || 10,
      creditLimit: input.creditLimit || 50000000,
      totalServices: 0,
      isActive: true,
      website: input.website,
      description: input.description || 'Đối tác mới được tạo trên hệ thống BBK Travel.',
      contract: {
        contractCode: input.contractCode,
        signedDate: input.contractValidFrom,
        validFrom: input.contractValidFrom,
        validTo: input.contractValidTo,
        status: 'active',
        termsSummary: `Chiết khấu thương mại ${input.commissionPercent || 10}%, thỏa thuận theo hợp đồng dịch vụ lữ hành.`,
        depositRequirement: input.depositRequirement || 'Theo thỏa thuận từng đoàn booking.',
        cancellationPolicy: input.cancellationPolicy || 'Áp dụng theo quy chế tiêu chuẩn.',
      },
      services: [],
      history: [],
    };

    db.unshift(newPartner);
    return JSON.parse(JSON.stringify(newPartner));
  },

  async updatePartner(input: UpdatePartnerInput): Promise<PartnerDetail> {
    await delay();
    const index = db.findIndex((p) => String(p.id) === String(input.id));
    if (index === -1) {
      throw new Error(`Không tìm thấy đối tác với mã ${input.id}`);
    }

    const current = db[index];
    const updated: PartnerDetail = {
      ...current,
      ...input,
      contract: {
        ...current.contract,
        contractCode: input.contractCode ?? current.contract.contractCode,
        validFrom: input.contractValidFrom ?? current.contract.validFrom,
        validTo: input.contractValidTo ?? current.contract.validTo,
        cancellationPolicy: input.cancellationPolicy ?? current.contract.cancellationPolicy,
      },
    };

    db[index] = updated;
    return JSON.parse(JSON.stringify(updated));
  },

  async togglePartnerStatus(id: Id): Promise<{ id: Id; isActive: boolean }> {
    await delay(150);
    const partner = db.find((p) => String(p.id) === String(id));
    if (!partner) {
      throw new Error(`Không tìm thấy đối tác với mã ${id}`);
    }
    partner.isActive = !partner.isActive;
    return { id, isActive: partner.isActive };
  },

  async deletePartner(id: Id): Promise<{ success: boolean }> {
    await delay();
    const index = db.findIndex((p) => String(p.id) === String(id));
    if (index === -1) {
      throw new Error(`Không tìm thấy đối tác với mã ${id}`);
    }
    db.splice(index, 1);
    return { success: true };
  },

  async createServiceItem(input: CreateServiceItemInput): Promise<ServiceItem> {
    await delay();
    const partner = db.find((p) => String(p.id) === String(input.partnerId));
    if (!partner) {
      throw new Error(`Không tìm thấy đối tác với mã ${input.partnerId}`);
    }

    const newService: ServiceItem = {
      id: `srv-${Date.now()}`,
      partnerId: input.partnerId,
      code: input.code,
      name: input.name,
      category: input.category || 'Dịch vụ tiêu chuẩn',
      unit: input.unit,
      publicPrice: input.publicPrice,
      netPrice: input.netPrice,
      minPax: input.minPax,
      focPolicy: input.focPolicy,
      description: input.description,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    if (!partner.services) {
      partner.services = [];
    }
    partner.services.push(newService);
    partner.totalServices = partner.services.length;

    return JSON.parse(JSON.stringify(newService));
  },

  async updateServiceItem(input: UpdateServiceItemInput): Promise<ServiceItem> {
    await delay();
    let targetService: ServiceItem | undefined;

    for (const partner of db) {
      const srvIndex = partner.services?.findIndex((s) => String(s.id) === String(input.id));
      if (srvIndex !== undefined && srvIndex !== -1 && partner.services) {
        partner.services[srvIndex] = {
          ...partner.services[srvIndex],
          ...input,
          updatedAt: new Date().toISOString(),
        };
        targetService = partner.services[srvIndex];
        break;
      }
    }

    if (!targetService) {
      throw new Error(`Không tìm thấy dịch vụ con với mã ${input.id}`);
    }

    return JSON.parse(JSON.stringify(targetService));
  },

  async deleteServiceItem(partnerId: Id, serviceId: Id): Promise<{ success: boolean }> {
    await delay();
    const partner = db.find((p) => String(p.id) === String(partnerId));
    if (!partner) {
      throw new Error(`Không tìm thấy đối tác với mã ${partnerId}`);
    }

    const srvIndex = partner.services?.findIndex((s) => String(s.id) === String(serviceId));
    if (srvIndex === undefined || srvIndex === -1) {
      throw new Error(`Không tìm thấy dịch vụ con với mã ${serviceId}`);
    }

    partner.services.splice(srvIndex, 1);
    partner.totalServices = partner.services.length;

    return { success: true };
  },

  async toggleServiceItemStatus(partnerId: Id, serviceId: Id): Promise<{ id: Id; isActive: boolean }> {
    await delay(150);
    const partner = db.find((p) => String(p.id) === String(partnerId));
    if (!partner) {
      throw new Error(`Không tìm thấy đối tác với mã ${partnerId}`);
    }

    const service = partner.services?.find((s) => String(s.id) === String(serviceId));
    if (!service) {
      throw new Error(`Không tìm thấy dịch vụ con với mã ${serviceId}`);
    }

    service.isActive = !service.isActive;
    return { id: serviceId, isActive: service.isActive };
  },
};
