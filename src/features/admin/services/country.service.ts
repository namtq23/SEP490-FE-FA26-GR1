import { isMock } from '@/lib/config';
import { countryApi } from './country.api';
import { countryMock } from './country.mock';
import type { CountryService } from './country.types';

/** Quản trị › Khu vực (quốc gia). API thật khi tắt mock danh mục (`catalog`). */
export const countryService: CountryService = isMock('catalog') ? countryMock : countryApi;
