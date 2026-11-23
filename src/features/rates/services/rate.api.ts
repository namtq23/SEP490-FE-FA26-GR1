import type { RateService } from './rate.service';
import { getRepositoryEntries, getRepositoryItemRates, searchRepository } from './rate-repository.api';
import { getRateVersions } from './rate-versions.api';

export const rateApi: RateService = {
  search: searchRepository,
  getEntries: getRepositoryEntries,
  itemRates: getRepositoryItemRates,
  versions: getRateVersions,
};
