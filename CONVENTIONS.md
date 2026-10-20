# Snaf Admin — quy ước code

Trang quản trị cho Snaf (app ghi calo bằng AI). React 19 + Vite + TypeScript strict + Tailwind 3 + React Query 5 + React Router 7 + Recharts 2 + lucide-react. UI 100% tiếng Việt.

## Cấu trúc

- `src/lib/api.ts`: `api<T>(path, {method, query, body})` trả về `result` của ApiResponse, tự refresh token. Lỗi ném `ApiError` (`.message` tiếng Việt từ backend, `.fields` khi lỗi validation). `errorMessage(err)`.
- `src/lib/types.ts`: kiểu DTO backend. **Đọc chú thích UTC/VN** của từng field datetime.
- `src/api/admin.ts`: mọi hook React Query (`useRevenue`, `useOrders`, `useMatchTransaction`...). Trang chỉ gọi hook ở đây; mutation đã tự invalidate cache.
- `src/lib/format.ts`: `formatVnd`, `formatVndCompact`, `formatNumber`, `formatPercent`, `formatUsd`, `formatDateTime(v, 'utc'|'vn')`, `formatDate`, `formatDayShort`, `formatRelative`.
- `src/lib/labels.ts`: nhãn + tone badge cho enum (`ORDER_STATUS`, `TRANSACTION_STATUS`, `TRANSACTION_STATUS_HINT`, `RESOLUTION`, `ACCOUNT_STATUS`, `PLAN`, `BILLING_CYCLE`, `SUBSCRIPTION_SOURCE`).
- `src/lib/useDateRange.ts`: `useDateRange()` lưu `?from=&to=` trên URL; `DateRangePicker` để chọn.
- `src/components/ui/*`: `Button`, `IconButton`, `Badge`, `Card`/`CardHeader`/`CardBody`/`InfoRow`, `StatCard`, `DataTable` + `Column<T>`, `Pagination` (page từ 0), `Modal`, `Field`/`Input`/`Select`/`Textarea`/`Checkbox`, `Segmented`, `useToast()`, `Spinner`/`Skeleton`/`EmptyState`/`ErrorState`.
- `src/components/charts.tsx`: `useChartColors()`, `axisProps(color)`, `ChartTooltip`. `RevenueChart.tsx` là mẫu chart.
- `src/pages/OverviewPage.tsx`: trang mẫu — bắt chước bố cục, mật độ và cách xử lý loading/error.

## Quy tắc UI (từ ui-ux-pro-max)

- Chỉ dùng màu token Tailwind (`bg-surface`, `text-fg-muted`, `text-primary`, `bg-danger-soft`...). Không hex cứng, không màu Tailwind mặc định (`bg-blue-500`). Chart lấy màu từ `useChartColors()`.
- Icon lucide-react, không emoji. Icon trang trí `aria-hidden`; nút chỉ có icon dùng `IconButton label=...`.
- Số liệu: `tabular` + `font-mono` cho số lớn trong StatCard (StatCard đã làm sẵn); cột số trong bảng `align: 'right'` và class `tabular`.
- Luôn có trạng thái loading (Skeleton / DataTable loading), lỗi (`ErrorState` có nút Thử lại), rỗng (`EmptyState` có mô tả).
- Bảng rộng nằm trong `DataTable` (đã `overflow-x-auto`); cột phụ `hideOnMobile`. Layout responsive 375px → 1440px, không cuộn ngang trang.
- Chart: có `figcaption sr-only` tóm tắt; không phân biệt series chỉ bằng màu (thêm legend/nhãn); < 4 điểm dữ liệu thì dùng số thay chart.
- Form: label hiển thị (dùng `Field`), lỗi ngay dưới field, nút submit có `loading`. Hành động phá huỷ/ảnh hưởng tiền phải có Modal xác nhận nói rõ hậu quả.
- Sau mutation: `toast.success(...)`/`toast.error(errorMessage(err))`.
- Bộ lọc và trang hiện tại lưu trên URL search params (`useSearchParams`) để F5/chia sẻ link giữ nguyên.
- Mỗi trang: `export default function XxxPage()`, mở đầu bằng `<PageHeader title description actions />`.
- Comment trong code bằng tiếng Việt, ngắn, chỉ khi cần giải thích "tại sao".
