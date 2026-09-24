import { USE_MOCK } from '@/services/config';
import { surveyMockService as mock } from './survey.mock';
import { surveyApiService as real } from './survey.api';
import type { SurveyService } from './survey.types';

export const surveyService: SurveyService = USE_MOCK ? mock : real;
