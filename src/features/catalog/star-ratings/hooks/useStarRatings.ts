import { useCallback, useEffect, useState } from 'react';
import type { HotelSummary } from '@/features/accommodation/services/hotel.types';
import { starRatingService } from '../services/starRating.service';
import type { StarRatingCategory, StarRatingCode, UpdateStarRatingInput } from '../services/starRating.types';

export function useStarRatings() {
  const [categories, setCategories] = useState<StarRatingCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCategories(await starRatingService.listCategories());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không tải được danh sách hạng sao.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const runMutation = async (operation: () => Promise<StarRatingCategory>) => {
    setSaving(true);
    setError('');
    try {
      const updated = await operation();
      setCategories((current) => current.map((item) => item.code === updated.code ? updated : item));
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Không lưu được thay đổi.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  return {
    categories, loading, saving, error, refresh, clearError: () => setError(''),
    update: (input: UpdateStarRatingInput) => runMutation(() => starRatingService.updateCategory(input)),
    setStatus: (code: StarRatingCode, active: boolean) => runMutation(() => starRatingService.setCategoryStatus(code, active)),
    getLinkedHotels: (code: StarRatingCode): Promise<HotelSummary[]> => starRatingService.getLinkedHotels(code),
  };
}
