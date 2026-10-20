# Snaf Admin

Trang quản trị Snaf: tổng quan, doanh thu, gói Pro, đối soát thanh toán SePay, người dùng, đánh giá, chi phí AI.

React 19 + Vite + TypeScript + Tailwind + React Query + Recharts. Gọi trực tiếp các API `/api/v1/admin/**` của Backend-App (yêu cầu tài khoản có role `ADMIN`).

## Chạy local

```bash
npm install
npm run dev        # http://localhost:5174
```

Mặc định gọi API production `https://snaf.xemtruyen.live/api/v1`. Đổi sang backend khác bằng file `.env.local`:

```
VITE_API_BASE_URL=http://localhost:8080/api/v1
```

Backend mặc định đã cho phép CORS `http://localhost:*`.

## Build & deploy (Cloudflare Pages)

```bash
npm run build      # ra thư mục dist/
```

- Build command: `npm run build`, output: `dist`.
- `public/_redirects` đã cấu hình SPA fallback để F5 ở `/users/...` không bị 404.
- **Thêm domain của trang admin vào `CORS_ALLOWED_ORIGINS`** trong `setup/.env` trên VPS (vd `https://snaf-admin.pages.dev`) rồi restart backend, nếu không trình duyệt sẽ chặn request.

## Cấu trúc

Xem [CONVENTIONS.md](CONVENTIONS.md). Design system (ui-ux-pro-max) ở `design-system/snaf-admin/MASTER.md`.
