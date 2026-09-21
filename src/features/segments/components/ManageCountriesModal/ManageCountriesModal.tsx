import { useState, useEffect, useMemo } from 'react';
import type { NationalitySegment, Country } from '../../services/segment.types';
import { Modal, Button } from '@/components';
import styles from './ManageCountriesModal.module.css';

interface ManageCountriesModalProps {
  isOpen: boolean;
  segment?: NationalitySegment;
  allCountries: Country[];
  onClose: () => void;
  onSave: (segmentId: string, countries: Country[]) => Promise<void>;
}

export function ManageCountriesModal({
  isOpen,
  segment,
  allCountries,
  onClose,
  onSave,
}: ManageCountriesModalProps) {
  const [assigned, setAssigned] = useState<Country[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (segment) {
      setAssigned(segment.countries ?? []);
    } else {
      setAssigned([]);
    }
    setSearchTerm('');
  }, [segment, isOpen]);

  const assignedCodes = useMemo(() => new Set(assigned.map((c) => c.code)), [assigned]);

  const filteredCountries = useMemo(() => {
    if (!searchTerm.trim()) return allCountries;
    const term = searchTerm.toLowerCase();
    return allCountries.filter(
      (c) => c.name.toLowerCase().includes(term) || c.code.toLowerCase().includes(term)
    );
  }, [allCountries, searchTerm]);

  if (!isOpen || !segment) return null;

  const handleAdd = (country: Country) => {
    if (!assignedCodes.has(country.code)) {
      setAssigned((prev) => [...prev, country]);
    }
  };

  const handleRemove = (code: string) => {
    setAssigned((prev) => prev.filter((c) => c.code !== code));
  };

  const handleSave = async () => {
    try {
      setSubmitting(true);
      await onSave(segment.id, assigned);
    } catch (err) {
      console.error('Failed to assign countries:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={`Quản lý quốc gia phân khúc: ${segment.name}`}
      onClose={onClose}
      size="lg"
    >
      <div className={styles.container}>
        {/* Header summary */}
        <div className={styles.segmentHeader}>
          <div className={styles.headerInfo}>
            <span
              className={styles.codeBadge}
              style={{ backgroundColor: segment.badgeColor || '#3182ce' }}
            >
              {segment.code}
            </span>
            <span className={styles.segmentTitle}>{segment.internationalName}</span>
          </div>
          <span style={{ fontSize: '12.5px', color: '#718096' }}>
            Vùng: <strong>{segment.region}</strong>
          </span>
        </div>

        {/* Currently assigned countries */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>Các quốc gia đã gán vào phân khúc</span>
            <span className={styles.tagCount}>({assigned.length} quốc gia)</span>
          </div>
          <div className={styles.assignedBox}>
            {assigned.length === 0 ? (
              <div className={styles.emptyText}>
                Chưa có quốc gia nào được gán. Hãy chọn các quốc gia từ danh mục bên dưới.
              </div>
            ) : (
              assigned.map((c) => (
                <span key={c.code} className={styles.assignedTag}>
                  <span>{c.flagEmoji}</span>
                  <span>{c.name}</span>
                  <span style={{ fontSize: '10.5px', color: '#718096' }}>({c.code})</span>
                  <button
                    type="button"
                    className={styles.removeBtn}
                    onClick={() => handleRemove(c.code)}
                    title={`Xóa ${c.name} khỏi phân khúc`}
                  >
                    ✕
                  </button>
                </span>
              ))
            )}
          </div>
        </div>

        {/* Add from available countries list */}
        <div className={styles.section}>
          <div className={styles.sectionTitle}>
            <span>Danh mục quốc gia quốc tế khả dụng</span>
          </div>
          <div className={styles.searchBox}>
            <span className={styles.searchIcon}>🔍</span>
            <input
              type="text"
              className={styles.searchInput}
              placeholder="Tìm kiếm quốc gia theo tên tiếng Việt hoặc mã ISO (VD: Mỹ, Pháp, JP, KR...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className={styles.availableGrid}>
            {filteredCountries.length === 0 ? (
              <div className={styles.emptyText}>Không tìm thấy quốc gia phù hợp.</div>
            ) : (
              filteredCountries.map((c) => {
                const isSelected = assignedCodes.has(c.code);
                return (
                  <div
                    key={c.code}
                    className={`${styles.countryItem} ${
                      isSelected ? styles.countryItemDisabled : ''
                    }`}
                    onClick={() => !isSelected && handleAdd(c)}
                    title={isSelected ? 'Đã được gán' : `Nhấp để thêm ${c.name}`}
                  >
                    <div className={styles.countryItemInfo}>
                      <span>{c.flagEmoji}</span>
                      <span>{c.name}</span>
                    </div>
                    {isSelected ? (
                      <span style={{ color: '#38a169', fontSize: '11px' }}>✓ Đã gán</span>
                    ) : (
                      <span className={styles.addIcon}>+</span>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      <Modal.Footer>
        <Button variant="secondary" onClick={onClose} disabled={submitting}>
          Hủy
        </Button>
        <Button
          variant="primary"
          onClick={handleSave}
          disabled={submitting}
        >
          {submitting ? 'Đang lưu...' : 'Lưu danh sách quốc gia'}
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
