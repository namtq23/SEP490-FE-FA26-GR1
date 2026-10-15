import { useEffect } from 'react';

const LINK_ID = 'bbk-print-zh-fonts';
const HREF =
  'https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@400;600&family=Noto+Serif+SC:wght@600&display=swap';

/** Noto Serif SC / Noto Sans SC chỉ nạp khi mở bản in 中文 (DESIGN › Typography). */
export function useChinesePrintFonts(active: boolean): void {
  useEffect(() => {
    if (!active || document.getElementById(LINK_ID)) return;
    const link = document.createElement('link');
    link.id = LINK_ID;
    link.rel = 'stylesheet';
    link.href = HREF;
    document.head.appendChild(link);
  }, [active]);
}
