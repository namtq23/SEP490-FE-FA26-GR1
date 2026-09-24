import type { SeasonApiService } from './season.api';
import { seasonMockService } from './season.mock';

// Cho phép chuyển đổi linh hoạt giữa Mock Service và Real API qua biến môi trường
const isMock = import.meta.env.VITE_USE_MOCK !== 'false';

export const seasonService: SeasonApiService = isMock ? seasonMockService : seasonMockService;
