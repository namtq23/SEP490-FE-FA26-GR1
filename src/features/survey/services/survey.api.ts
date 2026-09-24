import { httpClient } from '@/services/httpClient';
import type { Id } from '@/types/common';
import type { HotelSurvey, HotelSurveyDetail, SurveyCriterion, SurveyService } from './survey.types';

export const surveyApiService: SurveyService = {
  getCriteria: () => httpClient<SurveyCriterion[]>('/hotel-surveys/criteria'),

  listSurveysBySurveyor: (surveyorId: Id) =>
    httpClient<HotelSurvey[]>(`/hotel-surveys?surveyorId=${encodeURIComponent(surveyorId)}`),

  getSurveyDetail: (id: Id) => httpClient<HotelSurveyDetail>(`/hotel-surveys/${id}`),
};
