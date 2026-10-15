import { httpClient } from '@/lib/http-client';
import type { SurveyService } from './survey.service';

export const surveyApi: SurveyService = {
  listBySupplier: (supplierId) => httpClient.get('/surveys', { supplierId }),
  get: (id) => httpClient.get(`/surveys/${id}`),
  prepare: (supplierId) => httpClient.get('/surveys/prepare', { supplierId }),
  listCriteria: () => httpClient.get('/survey-criteria'),
  create: (input) => httpClient.post('/surveys', input),
  update: (id, input) => httpClient.patch(`/surveys/${id}`, input),
  submit: (id) => httpClient.post(`/surveys/${id}/submit`),
  review: (id, comment) => httpClient.post(`/surveys/${id}/review`, { comment }),
};
