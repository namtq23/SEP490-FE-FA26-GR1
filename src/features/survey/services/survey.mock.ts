import type { Id } from '@/types/common';
import { MOCK_DELAY_MS } from '@/services/config';
import { mockCriteria, mockSurveys } from '../mocks/surveys.fixture';
import type { HotelSurvey, HotelSurveyDetail, SurveyService } from './survey.types';

const delay = (ms = MOCK_DELAY_MS) => new Promise((resolve) => setTimeout(resolve, ms));

const byDateDesc = (a: HotelSurvey, b: HotelSurvey) => b.surveyDate.localeCompare(a.surveyDate);

export const surveyMockService: SurveyService = {
  async getCriteria() {
    await delay();
    return [...mockCriteria];
  },

  async listSurveysBySurveyor(surveyorId: Id) {
    await delay();
    return mockSurveys.filter((s) => s.surveyorId === surveyorId).sort(byDateDesc);
  },

  async getSurveyDetail(id: Id): Promise<HotelSurveyDetail> {
    await delay();
    const survey = mockSurveys.find((s) => s.id === id);
    if (!survey) throw new Error('Không tìm thấy phiếu khảo sát');

    // Lần khảo sát gần nhất TRƯỚC đó của cùng khách sạn (bất kể người khảo sát)
    const previous = mockSurveys
      .filter((s) => s.hotelId === survey.hotelId && s.surveyDate < survey.surveyDate && s.status !== 'draft')
      .sort(byDateDesc)[0];

    return {
      ...survey,
      previousSurvey: previous && {
        id: previous.id,
        surveyDate: previous.surveyDate,
        overallScore: previous.overallScore,
        verdict: previous.verdict,
        scores: previous.scores,
        surveyorName: previous.surveyorName,
      },
    };
  },
};
