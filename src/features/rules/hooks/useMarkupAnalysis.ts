import { useState, useEffect, useCallback } from 'react';
import type { MarkupDashboardData } from '../services/rule.types';
import { ruleService } from '../services/rule.service';

export interface MarkupAnalysisQuery {
  season?: string;
  starRating?: string;
}

export function useMarkupAnalysis(initialQuery: MarkupAnalysisQuery = {}) {
  const [data, setData] = useState<MarkupDashboardData>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>();
  const [query, setQuery] = useState<MarkupAnalysisQuery>({
    season: 'all',
    starRating: 'all',
    ...initialQuery,
  });

  const reload = useCallback(() => {
    setLoading(true);
    setError(undefined);
    ruleService
      .getMarkupAnalysis(query)
      .then(setData)
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Lỗi khi tải dữ liệu phân tích Markup');
      })
      .finally(() => {
        setLoading(false);
      });
  }, [query.season, query.starRating]);

  useEffect(() => {
    reload();
  }, [reload]);

  return {
    data,
    loading,
    error,
    query,
    setQuery,
    reload,
  };
}
