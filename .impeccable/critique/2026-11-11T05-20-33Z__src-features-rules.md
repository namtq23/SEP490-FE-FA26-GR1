---
target: trang Quy tắc giá + hệ màu toàn cục
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 1
p1_count: 2
target_identity: "file:/Users/kenngoc/Downloads/Learning/do an/project/SEP490-FE-FA26-GR1/src/features/rules"
timestamp: 2026-11-11T05-20-33Z
slug: src-features-rules
---
# Critique: /rules (Quy tắc giá) + global visual system
Score 26/40 (Acceptable). H1 2, H2 3, H3 3, H4 2, H5 3, H6 3, H7 3, H8 2, H9 3, H10 2.
## Priority issues
- [P0] Expired rules show "Đang áp dụng" (QT-0012, validTo 30/09/2026). rule-columns.tsx:26-27, rule-filter.ts:18. Fix: derive expired status for rules like exceptions.
- [P1] Parchment palette, no surface hierarchy (tokens.css:26-57; paper/sheet/sheet-2 ~1.05-1.12:1; dusty teal #0f6e6b + mustard gold #b87a22). Fix: cool neutral base, white cards on grey page, fresher primary, warm coral/amber accent, soft shadow.
- [P1] Shape language too sharp: radius 2/4/6, xl-4xl capped at 6 (theme.css:77-84). Fix: sm6 md8 lg12 xl16, cards 12-16, controls 8, badges pill.
- [P2] Serif headings (base.css:26-32) + uppercase 11px table headers (table.css:4-13). Fix: Be Vietnam Pro 600-700 headings; sentence-case 12.5-13px headers.
- [P2] Switch + badge redundant (rule-columns.tsx:32-44, 95-99); 3 filter idioms across /rules, /suppliers, /price-sheets.
- [P3] Non-text contrast: unchecked switch 1.32:1, input border 1.79:1, row hover 1.12:1.
## Detector
CLI 0 findings (rules, app/layout, components). Overlay: cream/beige palette banner, sidebar width transition, subtitle line-length ~129ch.
