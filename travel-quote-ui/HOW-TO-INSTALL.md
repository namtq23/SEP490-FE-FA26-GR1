# Cách cài & dùng skill `travel-quote-ui` (gửi cho nhóm đồ án)

Skill này giúp Claude Code dựng **UI React + TypeScript** cho hệ thống báo giá tour theo đúng chuẩn nhóm: UI-first, mock data, dễ gắn API sau, component/CSS chia nhỏ.

## 1. Cài đặt

Copy **cả thư mục `travel-quote-ui/`** này vào một trong hai nơi trong repo dự án:

```
<repo>/.claude/skills/travel-quote-ui/     ← dùng chung cả nhóm (commit vào git) ✅ nên dùng
```
hoặc dùng riêng máy cá nhân:
```
~/.claude/skills/travel-quote-ui/
```

Cấu trúc phải giữ nguyên:
```
travel-quote-ui/
├─ SKILL.md
├─ HOW-TO-INSTALL.md
├─ references/
│  ├─ project-structure.md
│  ├─ data-layer.md
│  ├─ component-conventions.md
│  └─ modules.md
└─ templates/
   ├─ base-config.md        # cấu hình base đã ghim version & kiểm chứng
   ├─ feature-scaffold.md
   └─ page-and-modal.md
```

## 2. Dùng

Trong Claude Code tại repo dự án, chỉ cần yêu cầu tự nhiên, ví dụ:
- "Scaffold dự án UI theo skill travel-quote-ui"
- "Dựng màn hình danh sách khách sạn (FE-05)"
- "Thêm module catalog: quản lý mùa"
- "Làm màn nhập bảng giá đa chiều PriceSheetEditor"

Claude sẽ tự nạp skill (theo `description`) và làm theo quy ước. Có thể gọi thẳng: `/travel-quote-ui`.

## 3. Quy ước bất di bất dịch (nhắc cả nhóm)

1. Component **không gọi `fetch`** — luôn qua `hooks` → `services`.
2. Đổi mock→API: chỉ sửa `*.api.ts` + đặt `VITE_USE_MOCK=false`. UI không đổi.
3. Mỗi component 1 thư mục + 1 file `.module.css` riêng.
4. Màu/spacing lấy từ `src/styles/tokens.css` (`var(--...)`), không hardcode.
5. Mỗi người 1 feature module trong `src/features/` để tránh xung đột git.

## 4. Chia việc gợi ý

Xem bảng "Thứ tự build đề xuất" trong `references/modules.md`. Người phụ trách seam/khung dựng trước (scaffold + primitives + tokens + layout + login), rồi các bạn khác nhận từng feature module song song.
