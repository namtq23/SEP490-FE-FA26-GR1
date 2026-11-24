import type { FeedbackQuestion } from '@/features/quotes/services/quotation-feedback.api';

/**
 * UC-D04: sinh nội dung form từ bộ câu hỏi đang dùng.
 * - Google: một Google Apps Script, dán vào script.google.com và chạy một lần là tạo xong Google Form,
 *   kèm link điền sẵn MATOUR để dán lại vào Cấu hình.
 * - 问卷星: danh sách câu hỏi kèm kiểu câu để tạo tay (không có API miễn phí tương đương).
 */

export const FORM_TITLE = 'BBK Travel – Feedback / Phản hồi / 反馈';
export const FORM_DESCRIPTION =
  'Cảm ơn quý khách đã đi tour cùng BBK Travel. / Thank you for travelling with BBK Travel. / 感谢您参加BBK旅游的行程。';
export const CONSENT_CHOICES = ['Có / Yes / 是', 'Không / No / 否'] as const;

const js = (s: string) => JSON.stringify(s);

/** Một dòng lệnh FormApp cho mỗi câu hỏi. Mã câu quyết định kiểu câu. */
function scriptLine(q: FeedbackQuestion): string {
  const t = js(q.title);
  if (q.kind === 'rating') return `  form.addScaleItem().setTitle(${t}).setBounds(1, 5);`;
  switch (q.code) {
    case 'TOUR_CODE':
      return `  var tourItem = form.addTextItem().setTitle(${t}).setRequired(true);`;
    case 'RECOMMEND':
      return `  form.addScaleItem().setTitle(${t}).setBounds(0, 10);`;
    case 'BEST':
    case 'IMPROVE':
      return `  form.addParagraphTextItem().setTitle(${t});`;
    case 'CONSENT':
      return `  form.addMultipleChoiceItem().setTitle(${t}).setChoiceValues([${CONSENT_CHOICES.map(js).join(', ')}]);`;
    default:
      return `  form.addTextItem().setTitle(${t});`;
  }
}

export function buildGoogleFormScript(questions: FeedbackQuestion[]): string {
  return [
    '// BBK Travel – tạo Google Form feedback dùng chung mọi tour (UC-D04).',
    '// 1. Mở https://script.google.com → New project → dán toàn bộ đoạn này → Run (chạy hàm taoFormFeedbackBBK).',
    '// 2. Cấp quyền khi Google hỏi. 3. Mở View → Logs (Execution log) và chép 2 link vào Cấu hình › Feedback.',
    'function taoFormFeedbackBBK() {',
    `  var form = FormApp.create(${js(FORM_TITLE)});`,
    `  form.setDescription(${js(FORM_DESCRIPTION)});`,
    '  // Không giới hạn 1 lần/khách và không thu email: hai tuỳ chọn này bắt khách đăng nhập Google.',
    '  form.setLimitOneResponsePerUser(false);',
    '  form.setCollectEmail(false);',
    ...questions.map(scriptLine),
    "  var prefill = form.createResponse().withItemResponse(tourItem.createResponse('MATOUR')).toPrefilledUrl();",
    "  Logger.log('Link form: ' + form.getPublishedUrl());",
    "  Logger.log('Link điền sẵn (có MATOUR): ' + prefill);",
    "  Logger.log('Link sửa form: ' + form.getEditUrl());",
    '}',
    '',
  ].join('\n');
}

const kindLabel = (q: FeedbackQuestion) =>
  q.kind === 'rating'
    ? '量表题 1–5'
    : q.code === 'RECOMMEND'
      ? '量表题 0–10'
      : q.code === 'BEST' || q.code === 'IMPROVE'
        ? '多行填空'
        : q.code === 'CONSENT'
          ? `单选: ${CONSENT_CHOICES.join(' | ')}`
          : q.code === 'TOUR_CODE'
            ? '填空 (必填)'
            : '填空';

/** Danh sách để tạo tay trên 问卷星: số thứ tự · tiêu đề · kiểu câu (tên kiểu câu của 问卷星). */
export function buildWenjuanxingText(questions: FeedbackQuestion[]): string {
  return [
    FORM_TITLE,
    FORM_DESCRIPTION,
    '',
    ...questions.map((q, i) => `${i + 1}. ${q.title}\n   → ${kindLabel(q)}`),
    '',
  ].join('\n');
}
