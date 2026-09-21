import { useEffect, useState, type FormEvent } from 'react';
import { Button, Modal } from '@/components';
import type { StarRatingCategory, UpdateStarRatingInput } from '../../services/starRating.types';
import styles from './StarRatingEditModal.module.css';

interface Props {
  category: StarRatingCategory | null;
  saving: boolean;
  error: string;
  onClose: () => void;
  onSave: (input: UpdateStarRatingInput) => Promise<boolean>;
}

export function StarRatingEditModal({ category, saving, error, onClose, onSave }: Props) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  useEffect(() => {
    setName(category?.name ?? '');
    setDescription(category?.description ?? '');
  }, [category]);
  if (!category) return null;

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (await onSave({ code: category.code, name, description })) onClose();
  };

  return <Modal title="Chỉnh sửa hạng sao" onClose={onClose} size="md">
    <form onSubmit={(event) => { void submit(event); }} className={styles.form}>
      <p className={styles.note}>Mã phân loại <strong>{category.code}</strong> và số sao được cố định để giữ liên kết với dữ liệu khách sạn.</p>
      <label className={styles.field}>Tên hiển thị
        <input value={name} maxLength={80} required autoFocus onChange={(event) => setName(event.target.value)} />
      </label>
      <label className={styles.field}>Mô tả
        <textarea value={description} maxLength={300} rows={4} onChange={(event) => setDescription(event.target.value)} />
      </label>
      {error && <p className={styles.error} role="alert">{error}</p>}
      <div className={styles.footer}><Button type="button" variant="secondary" onClick={onClose}>Huỷ</Button><Button type="submit" disabled={saving || !name.trim()}>{saving ? 'Đang lưu…' : 'Lưu thay đổi'}</Button></div>
    </form>
  </Modal>;
}
