import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { Banner } from '@/components/common/Banner';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/format';
import { httpClient } from '@/lib/http-client';
import '../components/print/quote-print.css';
import { useChinesePrintFonts } from '../hooks/use-print-fonts';
import { useQuotationFeedbackLinks } from '../hooks/use-quotation-feedback';
import { useQuotation } from '../hooks/use-quotes';
import type { PrintLanguage } from '../services/quotation.types';
import { PRINT_LANGUAGES } from '../utils/print-labels';

interface GroupSummary {
  id: number;
  quotationId: number | null;
}

interface GroupGuest {
  id: number;
  fullName: string;
  nationality?: string | null;
  passportReceived?: boolean | null;
  visaTypeName?: string | null;
  visaType?: string | null;
  specialNotes?: string | null;
  notes?: string | null;
}

interface GroupDetail {
  id: number;
  guests?: GroupGuest[];
}

const GUIDE_LABELS: Record<
  PrintLanguage,
  {
    eyebrow: string;
    tourCode: string;
    duration: string;
    guestsCount: string;
    missingPassport: string;
    sectionItinerary: string;
    dayPrefix: string;
    generalService: string;
    noItinerary: string;
    sectionGuests: string;
    colIndex: string;
    colName: string;
    colNationality: string;
    colPassport: string;
    colVisa: string;
    colNotes: string;
    passportYes: string;
    passportNo: string;
    noGuests: string;
    feedbackTitle: string;
    supplierPrefix: string;
  }
> = {
  vi: {
    eyebrow: 'BBK Travel · Tài liệu Hướng dẫn viên',
    tourCode: 'Mã tour',
    duration: 'Thời gian',
    guestsCount: 'Số khách',
    missingPassport: 'Khách chưa ghi nhận hộ chiếu',
    sectionItinerary: '1. Lịch trình & Nhà cung cấp',
    dayPrefix: 'Ngày',
    generalService: 'Dịch vụ chung',
    noItinerary: 'Chưa có chi tiết lịch trình theo ngày.',
    sectionGuests: '2. Danh sách đoàn khách',
    colIndex: 'STT',
    colName: 'Họ tên',
    colNationality: 'Quốc tịch',
    colPassport: 'Hộ chiếu',
    colVisa: 'Loại visa',
    colNotes: 'Ghi chú đặc biệt',
    passportYes: 'Đã nhận',
    passportNo: 'Chưa nhận',
    noGuests: 'Chưa có danh sách thành viên đoàn gắn với báo giá này.',
    feedbackTitle: 'Đánh giá chuyến đi · Tour Feedback · 行程反馈',
    supplierPrefix: 'NCC',
  },
  en: {
    eyebrow: 'BBK Travel · Tour Guide Dossier',
    tourCode: 'Tour Code',
    duration: 'Duration',
    guestsCount: 'Group Size',
    missingPassport: 'Guests missing passport confirmation',
    sectionItinerary: '1. Itinerary & Suppliers',
    dayPrefix: 'Day',
    generalService: 'General Services',
    noItinerary: 'No day-by-day itinerary items.',
    sectionGuests: '2. Passenger Roster',
    colIndex: '#',
    colName: 'Full Name',
    colNationality: 'Nationality',
    colPassport: 'Passport',
    colVisa: 'Visa Type',
    colNotes: 'Special Notes',
    passportYes: 'Received',
    passportNo: 'Pending',
    noGuests: 'No passenger roster linked to this quotation yet.',
    feedbackTitle: 'Tour Feedback · Đánh giá chuyến đi · 行程反馈',
    supplierPrefix: 'Supplier',
  },
  zh: {
    eyebrow: 'BBK Travel · 导游出团单',
    tourCode: '团号',
    duration: '行程日期',
    guestsCount: '人数',
    missingPassport: '尚未收到护照的客人',
    sectionItinerary: '1. 行程安排与供应商',
    dayPrefix: '第',
    generalService: '通用服务',
    noItinerary: '暂无每日行程明细。',
    sectionGuests: '2. 团员名单',
    colIndex: '序号',
    colName: '姓名',
    colNationality: '国籍',
    colPassport: '护照',
    colVisa: '签证类型',
    colNotes: '特殊备注',
    passportYes: '已收',
    passportNo: '未收',
    noGuests: '暂未关联团员名单。',
    feedbackTitle: '行程反馈 · Tour Feedback · Đánh giá chuyến đi',
    supplierPrefix: '供应商',
  },
};

export function GuidePrintPage() {
  const { quoteId = '' } = useParams();
  const [lang, setLang] = useState<PrintLanguage>('vi');
  useChinesePrintFonts(lang === 'zh');

  const t = GUIDE_LABELS[lang];
  const { data: quote, isLoading, error } = useQuotation(quoteId);
  const links = useQuotationFeedbackLinks(quoteId);

  const groupsQuery = useQuery({
    queryKey: ['group-operations', 'by-quote', quoteId],
    queryFn: () => httpClient.get<GroupSummary[]>('/group-operations'),
    enabled: !!quoteId,
  });

  const matchedGroup = groupsQuery.data?.find((g) => String(g.quotationId) === String(quoteId));

  const groupDetailQuery = useQuery({
    queryKey: ['group-operations', matchedGroup?.id, 'guide-print'],
    queryFn: () => httpClient.get<GroupDetail>(`/group-operations/${matchedGroup!.id}`),
    enabled: !!matchedGroup?.id,
  });

  if (isLoading) return <Skeleton className="m-6 h-96 w-full" />;
  if (error || !quote?.apiDetail) {
    return (
      <div className="m-6">
        <Banner variant="danger" title="Không tải được báo giá" detail={error?.message ?? 'Báo giá không tồn tại.'} />
      </div>
    );
  }

  const detail = quote.apiDetail;
  const guests = groupDetailQuery.data?.guests ?? [];
  const missingPassportGuests = guests.filter((g) => !g.passportReceived);

  const googleLink = links.data?.find((l) => l.source === 'GOOGLE_FORM')?.url;
  const wjxLink = links.data?.find((l) => l.source === 'WENJUANXING')?.url;

  const groupedDays = Array.from(
    detail.items.reduce((map, item) => {
      const day = item.dayNumber ?? 0;
      const list = map.get(day) ?? [];
      list.push(item);
      map.set(day, list);
      return map;
    }, new Map<number, typeof detail.items>()),
  )
    .sort(([a], [b]) => a - b)
    .map(([dayNumber, items]) => ({ dayNumber, items }));

  return (
    <div className="light flow-root min-h-screen bg-sheet-2 text-ink print:bg-print-paper">
      {/* Toolbar không in */}
      <div
        data-print-hidden
        className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-3 border-b border-rule bg-sheet px-6 py-3 print:hidden"
      >
        <div className="flex items-center gap-3">
          <Button variant="outline" size="sm" asChild>
            <Link to={`/quotes/${quoteId}`}>
              <ArrowLeft aria-hidden /> Quay lại báo giá
            </Link>
          </Button>
          <span className="text-body-sm font-semibold">
            Bản in HDV · {detail.quotationNumber}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-rule bg-sheet-2 p-0.5">
            {PRINT_LANGUAGES.map((l) => (
              <button
                key={l.value}
                type="button"
                onClick={() => setLang(l.value)}
                className={`rounded px-2.5 py-1 text-caption font-medium transition-colors ${
                  lang === l.value ? 'bg-primary text-white' : 'text-ink-2 hover:text-ink'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <Button size="sm" onClick={() => window.print()}>
            <Printer aria-hidden /> In / Xuất PDF
          </Button>
        </div>
      </div>

      {/* Khổ A4 */}
      <div className="mx-auto my-6 flex w-full max-w-[210mm] flex-col gap-6 bg-print-paper p-[16mm] shadow-sm print:my-0 print:p-0 print:shadow-none">
        {/* Header */}
        <header className="border-b-2 border-ink pb-4">
          <div className="text-caption font-semibold uppercase tracking-wider text-ink-3">
            {t.eyebrow}
          </div>
          <h1 className="mt-1 text-2xl font-bold text-ink">
            {detail.tourName ?? quote.tourName}
          </h1>
          <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 text-body-sm text-ink-2">
            <span>
              <b>{t.tourCode}:</b> {detail.quotationNumber}
            </span>
            <span>
              <b>{t.duration}:</b> {formatDate(detail.startDate)} – {formatDate(detail.endDate)}
            </span>
            <span>
              <b>{t.guestsCount}:</b> {detail.payingGuestCount} + {detail.focGuestCount} FOC
            </span>
          </div>
        </header>

        {/* Cảnh báo khách chưa nhận hộ chiếu ở trang đầu */}
        {missingPassportGuests.length > 0 && (
          <section className="rounded-md border border-danger/40 bg-danger/5 p-3">
            <h2 className="text-body-sm font-bold text-danger">
              ⚠ {t.missingPassport} ({missingPassportGuests.length})
            </h2>
            <p className="mt-1 text-caption text-ink-2">
              {missingPassportGuests.map((g) => g.fullName).join(', ')}
            </p>
          </section>
        )}

        {/* Lịch trình & NCC (không giá) */}
        <section>
          <h2 className="mb-2 border-b border-rule pb-1 text-base font-bold uppercase text-ink">
            {t.sectionItinerary}
          </h2>
          {groupedDays.length > 0 ? (
            <div className="flex flex-col gap-3">
              {groupedDays.map(({ dayNumber, items }) => (
                <div key={dayNumber} className="rounded border border-rule p-3">
                  <div className="font-semibold text-ink">
                    {dayNumber > 0
                      ? lang === 'zh'
                        ? `第 ${dayNumber} 天`
                        : `${t.dayPrefix} ${dayNumber}`
                      : t.generalService}
                  </div>
                  <ul className="mt-1.5 list-disc pl-5 text-caption text-ink-2">
                    {items.map((item) => (
                      <li key={item.id}>
                        <span className="font-medium text-ink">
                          {item.supplierName ?? item.serviceCategory}
                        </span>
                        {item.supplierName && item.serviceCategory ? ` (${item.serviceCategory})` : ''}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-caption text-ink-3">{t.noItinerary}</p>
          )}
        </section>

        {/* Danh sách đoàn khách */}
        <section>
          <h2 className="mb-2 border-b border-rule pb-1 text-base font-bold uppercase text-ink">
            {t.sectionGuests} ({guests.length})
          </h2>
          {guests.length > 0 ? (
            <table className="w-full border-collapse text-caption">
              <thead>
                <tr className="border-b border-rule bg-sheet-2 text-left">
                  <th className="p-2">{t.colIndex}</th>
                  <th className="p-2">{t.colName}</th>
                  <th className="p-2">{t.colNationality}</th>
                  <th className="p-2">{t.colPassport}</th>
                  <th className="p-2">{t.colVisa}</th>
                  <th className="p-2">{t.colNotes}</th>
                </tr>
              </thead>
              <tbody>
                {guests.map((g, idx) => (
                  <tr key={g.id} className="border-b border-rule/60">
                    <td className="p-2">{idx + 1}</td>
                    <td className="p-2 font-medium">{g.fullName}</td>
                    <td className="p-2">{g.nationality ?? '—'}</td>
                    <td className="p-2">{g.passportReceived ? t.passportYes : t.passportNo}</td>
                    <td className="p-2">{g.visaTypeName ?? g.visaType ?? '—'}</td>
                    <td className="p-2">{g.specialNotes ?? g.notes ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-caption text-ink-3">{t.noGuests}</p>
          )}
        </section>

        {/* Trang cuối: 2 mã QR Feedback */}
        <section className="mt-4 break-before-page rounded-lg border border-rule p-5">
          <h2 className="mb-4 text-center text-base font-bold uppercase text-ink">
            {t.feedbackTitle}
          </h2>
          <div className="grid grid-cols-2 gap-6">
            <div className="flex flex-col items-center rounded border border-rule p-4 text-center">
              <div className="text-body-sm font-bold">Feedback · Phản hồi (Quốc tế)</div>
              <p className="mt-1 text-caption text-ink-3">Quét mã bằng camera / Google Form</p>
              <div className="my-4 rounded bg-white p-2">
                {googleLink ? (
                  <QRCodeSVG value={googleLink} size={132} />
                ) : (
                  <div className="flex size-[132px] items-center justify-center border border-dashed border-rule text-caption text-ink-3">
                    Chưa có link Google Form
                  </div>
                )}
              </div>
              <div className="text-caption font-medium">Mã tour: {detail.quotationNumber}</div>
            </div>

            <div className="flex flex-col items-center rounded border border-rule p-4 text-center">
              <div className="text-body-sm font-bold">中国游客请扫此码</div>
              <p className="mt-1 text-caption text-ink-3">问卷星 · 请扫码填写反馈</p>
              <div className="my-4 rounded bg-white p-2">
                {wjxLink ? (
                  <QRCodeSVG value={wjxLink} size={132} />
                ) : (
                  <div className="flex size-[132px] items-center justify-center border border-dashed border-rule text-caption text-ink-3">
                    Chưa có link 问卷星
                  </div>
                )}
              </div>
              <div className="text-caption font-medium">团号: {detail.quotationNumber}</div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
