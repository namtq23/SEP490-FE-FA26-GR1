import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge, Button } from '@/components';
import { HotelOptionsEditor } from '../../components/HotelOptionsEditor/HotelOptionsEditor';
import { PricingSummary } from '../../components/PricingSummary/PricingSummary';
import { useQuotation } from '../../hooks/useQuotation';
import { quoteTotals } from '../../services/pricing';
import type { HotelOption, QuotationDraft } from '../../services/quotation.types';
import styles from './QuotationEditorPage.module.css';

const blankOption = (): HotelOption => ({
  id: crypto.randomUUID(), hotelName: '', area: '', star: 4, roomType: 'ROH', rooms: 1,
  nights: 1, netVndPerRoomNight: 0, source: 'requested',
});

const emptyDraft = (): QuotationDraft => {
  const first = blankOption();
  return {
    partnerName: '', tourName: '', market: '', itinerary: '', departureDate: '', returnDate: '',
    pax: 20, exchangeRateVnd: 26000, otherCostVndPerPax: 0, sellingUsdPerPax: 0,
    hotelOptions: [first, blankOption()], selectedHotelId: first.id, note: '',
  };
};

function validateForSend(draft: QuotationDraft): string | undefined {
  if (!draft.partnerName.trim() || !draft.tourName.trim() || !draft.market.trim() || !draft.itinerary.trim()) return 'Vui lòng nhập đối tác, tên chương trình, thị trường và lịch trình.';
  if (!draft.departureDate || !draft.returnDate || draft.returnDate < draft.departureDate) return 'Vui lòng kiểm tra ngày khởi hành và ngày kết thúc.';
  if (draft.pax <= 0 || draft.exchangeRateVnd <= 0) return 'Số khách và tỷ giá phải lớn hơn 0.';
  if (draft.hotelOptions.length < 2) return 'Báo giá gửi đối tác cần ít nhất 2 phương án khách sạn.';
  if (draft.hotelOptions.some((hotel) => !hotel.hotelName.trim() || !hotel.area.trim() || hotel.rooms <= 0 || hotel.nights <= 0 || hotel.netVndPerRoomNight <= 0)) return 'Vui lòng hoàn thành tên, khu vực, số phòng, số đêm và giá NET của từng phương án.';
  const selected = draft.hotelOptions.find((hotel) => hotel.id === draft.selectedHotelId);
  if (!selected) return 'Vui lòng chọn một phương án để tính giá.';
  if (selected.source === 'requested') return 'Phương án dùng để tính giá vẫn đang chờ nhà cung cấp báo giá.';
  if (selected.validUntil && selected.validUntil < draft.departureDate) return 'Giá của phương án đã chọn hết hiệu lực trước ngày khởi hành.';
  if (draft.sellingUsdPerPax <= 0 || quoteTotals(draft).profitUsd < 0) return 'Giá bán phải lớn hơn 0 và không thấp hơn tổng chi phí ước tính.';
  return undefined;
}

export function QuotationEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data, loading, error: loadError, save, transition } = useQuotation(id);
  const [draft, setDraft] = useState<QuotationDraft>(emptyDraft);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (data) setDraft({ ...data, hotelOptions: structuredClone(data.hotelOptions) });
  }, [data]);

  const readonly = data?.status === 'confirmed';
  const update = (patch: Partial<QuotationDraft>) => setDraft((previous) => ({ ...previous, ...patch }));

  const handleSave = async () => {
    if (!draft.partnerName.trim() || !draft.tourName.trim()) { setError('Cần nhập đối tác và tên chương trình để lưu bản nháp.'); return; }
    setBusy(true); setError(''); setMessage('');
    try {
      const saved = await save(draft);
      setMessage('Đã lưu bản nháp trên mock data.');
      if (!id) navigate(`/quotes/${saved.id}`, { replace: true });
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể lưu báo giá.'); }
    finally { setBusy(false); }
  };

  const handleTransition = async () => {
    if (!id || !data) return;
    if (data.status === 'draft') {
      const validation = validateForSend(draft);
      if (validation) { setError(validation); return; }
    }
    setBusy(true); setError(''); setMessage('');
    try {
      if (data.status === 'sent') {
        const validation = validateForSend(draft);
        if (validation) { setError(validation); return; }
        await save(draft);
        await transition(id, 'confirmed');
        setMessage('Đã ghi nhận đối tác xác nhận báo giá trong mock data.');
      } else {
        await save(draft);
        await transition(id, 'sent');
        setMessage('Đã ghi nhận trạng thái “đã gửi” trong mock data. Hệ thống chưa gửi email.');
      }
    } catch (err) { setError(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.'); }
    finally { setBusy(false); }
  };

  const suggestPrice = () => {
    const costPerPax = draft.pax > 0 ? quoteTotals(draft).costUsd / draft.pax : 0;
    update({ sellingUsdPerPax: Math.ceil(costPerPax + 12) });
  };

  if (loading) return <div className={styles.page}>Đang tải báo giá...</div>;
  if (loadError) return <div className={styles.page}><div className={styles.error}>{loadError}</div><Button variant="secondary" onClick={() => navigate('/quotes')}>Về danh sách</Button></div>;

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div><button type="button" className={styles.back} onClick={() => navigate('/quotes')}>← Danh sách báo giá</button><h1>{data ? `${data.code} · ${data.tourName}` : 'Tạo báo giá tour'}</h1><p>Quản lý phương án khách sạn, chi phí và giá bán theo đoàn.</p></div>
        <div className={styles.headerActions}>{data && <Badge variant={data.status === 'confirmed' ? 'success' : data.status === 'sent' ? 'info' : 'default'}>{data.status === 'confirmed' ? 'Đã xác nhận' : data.status === 'sent' ? 'Đã ghi nhận gửi' : 'Bản nháp'}</Badge>}{!readonly && <Button type="button" variant="secondary" onClick={handleSave} disabled={busy}>Lưu bản nháp</Button>}{data && data.status !== 'confirmed' && <Button type="button" onClick={handleTransition} disabled={busy}>{data.status === 'sent' ? 'Ghi nhận đối tác xác nhận' : 'Ghi nhận đã gửi'}</Button>}</div>
      </header>
      {error && <div className={styles.error} role="alert">{error}</div>}
      {message && <div className={styles.success} role="status">{message}</div>}
      <div className={styles.columns}>
        <div className={styles.main}>
          <section className={styles.card}>
            <div className={styles.sectionTitle}><h2>Thông tin đoàn và đối tác</h2><span>Thông tin đầu vào của báo giá</span></div>
            <div className={styles.formGrid}>
              <label>Đối tác *<input value={draft.partnerName} onChange={(e) => update({ partnerName: e.target.value })} disabled={readonly} placeholder="Tên đối tác đặt đoàn" /></label>
              <label>Tên chương trình *<input value={draft.tourName} onChange={(e) => update({ tourName: e.target.value })} disabled={readonly} placeholder="Ví dụ: Hà Nội – Hạ Long 5N4Đ" /></label>
              <label>Thị trường khách<input value={draft.market} onChange={(e) => update({ market: e.target.value })} disabled={readonly} placeholder="Đài Loan" /></label>
              <label>Số khách<input type="number" min="1" value={draft.pax} onChange={(e) => update({ pax: Number(e.target.value) })} disabled={readonly} /></label>
              <label>Ngày khởi hành<input type="date" value={draft.departureDate} onChange={(e) => update({ departureDate: e.target.value })} disabled={readonly} /></label>
              <label>Ngày kết thúc<input type="date" value={draft.returnDate} onChange={(e) => update({ returnDate: e.target.value })} disabled={readonly} /></label>
              <label className={styles.wide}>Lịch trình<input value={draft.itinerary} onChange={(e) => update({ itinerary: e.target.value })} disabled={readonly} placeholder="Hà Nội → Ninh Bình → Hạ Long" /></label>
            </div>
          </section>
          <HotelOptionsEditor options={draft.hotelOptions} selectedId={draft.selectedHotelId} departureDate={draft.departureDate} disabled={readonly} onChange={(hotelOptions) => update({ hotelOptions, selectedHotelId: hotelOptions.some((hotel) => hotel.id === draft.selectedHotelId) ? draft.selectedHotelId : hotelOptions[0]?.id ?? '' })} onSelect={(selectedHotelId) => update({ selectedHotelId })} />
          <section className={styles.card}>
            <div className={styles.sectionTitle}><h2>Ghi chú</h2><span>Điều kiện và việc cần xác nhận</span></div>
            <textarea value={draft.note} onChange={(e) => update({ note: e.target.value })} disabled={readonly} rows={4} placeholder="Ví dụ: giá năm tới đang ước tính, cần xin lại offer trước khi chốt..." />
          </section>
        </div>
        <aside className={styles.side}>
          <section className={styles.card}>
            <div className={styles.sectionTitle}><h2>Thông số tính giá</h2><span>Kiểm tra thủ công với giá nhà cung cấp</span></div>
            <div className={styles.sideFields}>
              <label>Tỷ giá VND / 1 USD<input type="number" min="1" value={draft.exchangeRateVnd} onChange={(e) => update({ exchangeRateVnd: Number(e.target.value) })} disabled={readonly} /></label>
              <label>Chi phí dịch vụ khác / khách (VND)<input type="number" min="0" value={draft.otherCostVndPerPax} onChange={(e) => update({ otherCostVndPerPax: Number(e.target.value) })} disabled={readonly} /></label>
              <label>Giá bán / khách (USD)<input type="number" min="0" value={draft.sellingUsdPerPax} onChange={(e) => update({ sellingUsdPerPax: Number(e.target.value) })} disabled={readonly} /></label>
            </div>
          </section>
          <PricingSummary quote={draft} onSuggestPrice={suggestPrice} disabled={readonly} />
        </aside>
      </div>
    </div>
  );
}
