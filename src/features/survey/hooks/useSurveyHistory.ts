import { useCallback, useEffect, useMemo, useState } from 'react';
import type { Id } from '@/types/common';
import type { HotelSurvey, HotelSurveyDetail, SurveyCriterion, SurveyVerdict } from '../services/survey.types';
import { surveyService } from '../services/survey.service';

export interface SurveyFilters {
  search: string;
  verdict: SurveyVerdict | 'all';
  year: string | 'all';
}

export interface SurveyHistoryStats {
  totalSurveys: number;
  hotelsSurveyed: number;
  averageScore: number;
  recommendedRate: number; // % số phiếu (không tính nháp) được đề xuất hợp tác
}

const INITIAL_FILTERS: SurveyFilters = { search: '', verdict: 'all', year: 'all' };

/** Lịch sử khảo sát của 1 nhân viên + chi tiết phiếu đang mở. */
export function useSurveyHistory(surveyorId: Id) {
  const [criteria, setCriteria] = useState<SurveyCriterion[]>([]);
  const [surveys, setSurveys] = useState<HotelSurvey[]>([]);
  const [filters, setFilters] = useState<SurveyFilters>(INITIAL_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();

  const [detail, setDetail] = useState<HotelSurveyDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(undefined);
    try {
      const [criteriaList, surveyList] = await Promise.all([
        surveyService.getCriteria(),
        surveyService.listSurveysBySurveyor(surveyorId),
      ]);
      setCriteria(criteriaList);
      setSurveys(surveyList);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không tải được lịch sử khảo sát');
    } finally {
      setLoading(false);
    }
  }, [surveyorId]);

  useEffect(() => {
    load();
  }, [load]);

  const years = useMemo(
    () => [...new Set(surveys.map((s) => s.surveyDate.slice(0, 4)))].sort().reverse(),
    [surveys]
  );

  const filteredSurveys = useMemo(() => {
    const q = filters.search.trim().toLowerCase();
    return surveys.filter(
      (s) =>
        (!q || s.hotelName.toLowerCase().includes(q) || s.area.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)) &&
        (filters.verdict === 'all' || s.verdict === filters.verdict) &&
        (filters.year === 'all' || s.surveyDate.startsWith(filters.year))
    );
  }, [surveys, filters]);

  const stats = useMemo<SurveyHistoryStats>(() => {
    const done = surveys.filter((s) => s.status !== 'draft');
    const avg = done.length ? done.reduce((sum, s) => sum + s.overallScore, 0) / done.length : 0;
    return {
      totalSurveys: surveys.length,
      hotelsSurveyed: new Set(surveys.map((s) => s.hotelId)).size,
      averageScore: Math.round(avg * 100) / 100,
      recommendedRate: done.length
        ? Math.round((done.filter((s) => s.verdict === 'recommended').length / done.length) * 100)
        : 0,
    };
  }, [surveys]);

  const openDetail = async (id: Id) => {
    setDetailLoading(true);
    try {
      setDetail(await surveyService.getSurveyDetail(id));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Không tải được chi tiết phiếu khảo sát');
    } finally {
      setDetailLoading(false);
    }
  };

  return {
    criteria,
    surveys: filteredSurveys,
    totalCount: surveys.length,
    years,
    stats,
    filters,
    setFilters: (patch: Partial<SurveyFilters>) => setFilters((prev) => ({ ...prev, ...patch })),
    resetFilters: () => setFilters(INITIAL_FILTERS),
    loading,
    error,
    reload: load,
    detail,
    detailLoading,
    openDetail,
    closeDetail: () => setDetail(null),
  };
}
