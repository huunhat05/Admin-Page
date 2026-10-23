// Quy tắc slug/URL của chiến dịch — khớp validation của Backend để báo lỗi sớm.

/** Landing mặc định của Backend (LANDING_URL), chỉ dùng làm placeholder. */
export const LANDING_URL = 'https://snaf-home.pages.dev/'

export const SLUG_MIN = 3
export const SLUG_MAX = 40
const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/

/** "Ra mắt T11 — Đại hạ giá" → "ra-mat-t11-dai-ha-gia" */
export function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX)
    .replace(/-+$/, '')
}

/** Trả thông báo lỗi tiếng Việt, hoặc undefined nếu hợp lệ. */
export function validateSlug(slug: string): string | undefined {
  if (slug.length < SLUG_MIN || slug.length > SLUG_MAX) return `Slug dài ${SLUG_MIN}–${SLUG_MAX} ký tự.`
  if (!SLUG_PATTERN.test(slug)) {
    return 'Chỉ dùng chữ thường không dấu, số và dấu gạch ngang (không đặt ở đầu/cuối, không lặp liền nhau).'
  }
  return undefined
}

export function validateUrl(value: string): string | undefined {
  if (!value) return undefined
  try {
    const u = new URL(value)
    if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error('protocol')
  } catch {
    return 'Nhập URL đầy đủ, bắt đầu bằng http:// hoặc https://.'
  }
  return undefined
}
