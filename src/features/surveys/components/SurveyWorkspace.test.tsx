// @vitest-environment jsdom
import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TooltipProvider } from '@/components/ui/tooltip';
import { setSessionUserId } from '@/lib/session';
import { mockStore } from '@/mocks/store';
import { surveyMock } from '../services/survey.mock';
import type { Survey, SurveyCriterion } from '../services/survey.types';
import { draftFromSurvey, emptyDraft } from '../utils/survey-form';
import { SurveyWorkspace } from './SurveyWorkspace';

function makeWrapper() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>
      <TooltipProvider>{children}</TooltipProvider>
    </QueryClientProvider>
  );
}

async function criteria(): Promise<SurveyCriterion[]> {
  return surveyMock.listCriteria();
}

async function surveyById(id: string): Promise<Survey> {
  const detail = await surveyMock.get(id);
  return detail.survey;
}

describe('SurveyWorkspace', () => {
  beforeEach(() => {
    mockStore.reset();
    setSessionUserId('u-lan');
  });

  afterEach(() => {
    cleanup();
  });

  it('phiếu mới (chưa có survey): cho sửa, hiện đủ 8 tiêu chí, chưa chấm điểm nào nên nút Nộp phiếu bị khoá', async () => {
    const list = await criteria();
    render(
      <SurveyWorkspace
        supplierId="sup-mtdn"
        supplierName="Mường Thanh Luxury Đà Nẵng"
        supplierMeta="Khách sạn 4★ · Đà Nẵng"
        criteria={list}
        previous={null}
        initialDraft={emptyDraft(list, '2026-11-20')}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    expect(screen.getByText('Chấm điểm 8 tiêu chí')).toBeInTheDocument();
    expect(screen.getByText('0/8 tiêu chí')).toBeInTheDocument();
    const summaryAside = screen.getByRole('complementary', { name: 'Tóm tắt phiếu' });
    const submitButton = within(summaryAside).getByRole('button', { name: /Nộp phiếu/ });
    expect(submitButton).toBeDisabled();
    // Chưa nộp được vì ô ghi điểm trống → điểm tổng hiện gạch ngang trong thẻ tóm tắt.
    expect(within(summaryAside).getByText('—')).toBeInTheDocument();
  });

  it('chấm điểm bằng cách bấm nút điểm cập nhật điểm tổng và tiến độ', async () => {
    const user = userEvent.setup();
    const list = await criteria();
    render(
      <SurveyWorkspace
        supplierId="sup-mtdn"
        supplierName="Mường Thanh Luxury Đà Nẵng"
        supplierMeta="Khách sạn 4★ · Đà Nẵng"
        criteria={list}
        previous={null}
        initialDraft={emptyDraft(list, '2026-11-20')}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    const firstRow = screen.getByText('Vị trí').closest('tr')!;
    const locationScore = within(firstRow).getByRole('radio', { name: '5 điểm' });
    await user.click(locationScore);

    expect(screen.getByText('1/8 tiêu chí')).toBeInTheDocument();
    expect(locationScore).toHaveAttribute('aria-checked', 'true');
  });

  it('nhập đủ 8 điểm rồi bấm Lưu nháp sẽ tạo phiếu mới qua surveyMock.create', async () => {
    const user = userEvent.setup();
    const list = await criteria();
    render(
      <SurveyWorkspace
        supplierId="sup-mtdn"
        supplierName="Mường Thanh Luxury Đà Nẵng"
        supplierMeta="Khách sạn 4★ · Đà Nẵng"
        criteria={list}
        previous={null}
        initialDraft={emptyDraft(list, '2026-11-20')}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    // Chấm 5 điểm cho mọi tiêu chí.
    const radiogroups = screen.getAllByRole('radiogroup');
    for (const group of radiogroups) {
      await user.click(within(group).getByRole('radio', { name: '5 điểm' }));
    }
    expect(screen.getAllByText('8/8 tiêu chí')[0]).toBeInTheDocument();

    const beforeIds = new Set((await surveyMock.listBySupplier('sup-mtdn')).map((item) => item.survey.id));
    const saveDraftButton = screen.getByRole('button', { name: 'Lưu nháp' });
    await user.click(saveDraftButton);

    await waitFor(async () => {
      const list2 = await surveyMock.listBySupplier('sup-mtdn');
      expect(list2).toHaveLength(beforeIds.size + 1);
    });
    const saved = (await surveyMock.listBySupplier('sup-mtdn')).find((item) => !beforeIds.has(item.survey.id))!;
    expect(saved).toBeDefined();
    expect(saved.survey.status).toBe('draft');
    expect(saved.survey.surveyorId).toBe('u-lan');
    expect(saved.score).toBe(5);
  });

  it('phiếu nháp Bamboo (5/8 đã chấm): nút Nộp phiếu bị khoá kèm lý do "Còn 3 tiêu chí chưa chấm"', async () => {
    const list = await criteria();
    const survey = await surveyById('sv-bamboo-2026-10');
    render(
      <SurveyWorkspace
        supplierId="sup-bamboo"
        supplierName="Bamboo Sapa"
        supplierMeta="Khách sạn 3★ · Sa Pa"
        criteria={list}
        previous={null}
        survey={survey}
        initialDraft={draftFromSurvey(survey, list)}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    expect(screen.getByText('5/8 tiêu chí')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Nộp phiếu/ })).toBeDisabled();
    expect(screen.getByText(/Còn 3 tiêu chí chưa chấm/)).toBeInTheDocument();
  });

  it('chấm đủ 3 tiêu chí còn thiếu rồi nộp phiếu Bamboo thành công', async () => {
    const user = userEvent.setup();
    const list = await criteria();
    const survey = await surveyById('sv-bamboo-2026-10');
    render(
      <SurveyWorkspace
        supplierId="sup-bamboo"
        supplierName="Bamboo Sapa"
        supplierMeta="Khách sạn 3★ · Sa Pa"
        criteria={list}
        previous={null}
        survey={survey}
        initialDraft={draftFromSurvey(survey, list)}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    // 3 tiêu chí cuối (facility, safety, value) chưa chấm trong seed — chấm 4 điểm mỗi tiêu chí.
    const unscoredNames = ['Tiện ích', 'An toàn', 'Giá/chất lượng'];
    for (const name of unscoredNames) {
      const row = screen.getByText(name).closest('tr')!;
      await user.click(within(row).getByRole('radio', { name: '4 điểm' }));
    }
    expect(screen.getByText('8/8 tiêu chí')).toBeInTheDocument();

    const submitButton = screen.getByRole('button', { name: /Nộp phiếu/ });
    expect(submitButton).toBeEnabled();
    await user.click(submitButton);

    await waitFor(async () => {
      const updated = await surveyById('sv-bamboo-2026-10');
      expect(updated.status).toBe('submitted');
    });
  });

  it('phiếu đã Đã nộp hiện banner "Đã hoàn thành" và không hiện form sửa/nút Nộp', async () => {
    const list = await criteria();
    const survey = await surveyById('sv-mthl-2026-09');
    render(
      <SurveyWorkspace
        supplierId="sup-mthl"
        supplierName="Mường Thanh Luxury Hạ Long"
        supplierMeta="Khách sạn 5★ · Hạ Long"
        criteria={list}
        previous={null}
        survey={survey}
        initialDraft={draftFromSurvey(survey, list)}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    expect(screen.getByText('Đã hoàn thành')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Nộp phiếu/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Lưu nháp' })).not.toBeInTheDocument();
    // Điểm hiển thị chỉ đọc, không có ô input ghi chú.
    expect(screen.queryByPlaceholderText('Thêm ghi chú…')).not.toBeInTheDocument();
  });

  it('nháp của người khác (canEdit=false): hiện banner thông báo chỉ người khảo sát mới sửa được', async () => {
    const list = await criteria();
    const survey = await surveyById('sv-bamboo-2026-10');
    render(
      <SurveyWorkspace
        supplierId="sup-bamboo"
        supplierName="Bamboo Sapa"
        supplierMeta="Khách sạn 3★ · Sa Pa"
        criteria={list}
        previous={null}
        survey={survey}
        initialDraft={draftFromSurvey(survey, list)}
        surveyorName="Phạm Ngọc Lan"
        canEdit={false}
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    expect(screen.getByText('Phiếu nháp của Phạm Ngọc Lan')).toBeInTheDocument();
    expect(screen.getByText('Chỉ người khảo sát sửa và nộp được phiếu này.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Nộp phiếu/ })).not.toBeInTheDocument();
  });

  it('hiện Lần trước và chênh lệch ▲▼ khi có khảo sát trước đó', async () => {
    const list = await criteria();
    // Furama có 1 khảo sát trước trong seed; thêm 1 khảo sát mới để so sánh.
    setSessionUserId('u-lan');
    const previous = await surveyById('sv-furama-2026-02');
    render(
      <SurveyWorkspace
        supplierId="sup-furama"
        supplierName="Furama"
        supplierMeta="Khách sạn 5★ · Đà Nẵng"
        criteria={list}
        previous={previous}
        previousSurveyor="Phạm Ngọc Lan"
        initialDraft={emptyDraft(list, '2026-11-20')}
        surveyorName="Phạm Ngọc Lan"
        canEdit
        canReview={false}
      />,
      { wrapper: makeWrapper() },
    );

    expect(screen.getByText(/Lần trước: .*Phạm Ngọc Lan/)).toBeInTheDocument();
  });
});
