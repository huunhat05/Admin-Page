// Client gọi Backend: tự gắn Bearer token, gặp 401 thì refresh 1 lần (dùng chung 1 request refresh
// cho các call song song) rồi gọi lại; refresh hỏng → xoá token và báo về AuthProvider để về trang login.

export const API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL?.replace(/\/$/, '') || 'https://snaf.xemtruyen.live/api/v1'

const ACCESS_KEY = 'snaf-admin-access'
const REFRESH_KEY = 'snaf-admin-refresh'

export interface ApiEnvelope<T> {
  code: string
  message: string
  result: T
  timestamp?: string
  path?: string
}

export interface TokenResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresIn: number
}

export class ApiError extends Error {
  status: number
  code: string
  /** Lỗi validation: field → thông báo. */
  fields?: Record<string, string>

  constructor(status: number, code: string, message: string, fields?: Record<string, string>) {
    super(message)
    this.status = status
    this.code = code
    this.fields = fields
  }
}

export const tokenStore = {
  get access() {
    return safeGet(ACCESS_KEY)
  },
  get refresh() {
    return safeGet(REFRESH_KEY)
  },
  set(tokens: TokenResponse) {
    safeSet(ACCESS_KEY, tokens.accessToken)
    safeSet(REFRESH_KEY, tokens.refreshToken)
  },
  clear() {
    safeSet(ACCESS_KEY, null)
    safeSet(REFRESH_KEY, null)
  },
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* private mode — bỏ qua */
  }
}

let onSessionExpired: (() => void) | null = null
export function setSessionExpiredHandler(handler: (() => void) | null) {
  onSessionExpired = handler
}

let refreshing: Promise<boolean> | null = null

async function doRefresh(refreshToken: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    })
    if (!res.ok) return false
    const body = (await res.json()) as ApiEnvelope<TokenResponse>
    tokenStore.set(body.result)
    return true
  } catch {
    return false
  }
}

/**
 * Backend xoay vòng refresh token và thu hồi cả "họ" token nếu 1 token cũ bị dùng lại, nên nhiều tab
 * không được cùng gửi 1 refresh token. Khoá Web Locks dùng chung giữa các tab; vào được khoá mà token
 * đã khác lúc bắt đầu chờ nghĩa là tab khác vừa refresh xong → dùng luôn token mới.
 */
async function refreshTokens(): Promise<boolean> {
  const startRefresh = tokenStore.refresh
  if (!startRefresh) return false
  const run = async () => {
    const current = tokenStore.refresh
    if (!current) return false
    if (current !== startRefresh) return true
    return doRefresh(current)
  }
  if (typeof navigator !== 'undefined' && navigator.locks) {
    return navigator.locks.request('snaf-admin-refresh', run)
  }
  return run()
}

type Query = Record<string, string | number | boolean | null | undefined>

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  query?: Query
  body?: unknown
  /** false = không gắn token, không thử refresh (login/refresh). */
  auth?: boolean
}

function buildUrl(path: string, query?: Query) {
  const url = new URL(`${API_BASE_URL}${path}`)
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }
  return url.toString()
}

async function send(path: string, opts: RequestOptions, access: string | null): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (opts.body !== undefined) headers['Content-Type'] = 'application/json'
  if (access) headers.Authorization = `Bearer ${access}`
  return fetch(buildUrl(path, opts.query), {
    method: opts.method ?? 'GET',
    headers,
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  })
}

async function toError(res: Response): Promise<ApiError> {
  try {
    const body = (await res.json()) as Partial<ApiEnvelope<unknown>>
    const fields =
      body.result && typeof body.result === 'object' ? (body.result as Record<string, string>) : undefined
    return new ApiError(res.status, body.code ?? 'error', body.message ?? `Lỗi ${res.status}`, fields)
  } catch {
    return new ApiError(res.status, 'error', `Lỗi ${res.status}`)
  }
}

/** Gọi API và trả về `result` của ApiResponse. */
export async function api<T>(path: string, opts: RequestOptions = {}): Promise<T> {
  const usedAccess = opts.auth === false ? null : tokenStore.access
  let res: Response
  try {
    res = await send(path, opts, usedAccess)
  } catch {
    throw new ApiError(0, 'network', 'Không kết nối được máy chủ. Kiểm tra mạng và thử lại.')
  }

  if (res.status === 401 && opts.auth !== false) {
    // Token đã đổi (tab khác/request khác vừa refresh) → gọi lại luôn, không refresh thêm
    let ok = tokenStore.access !== null && tokenStore.access !== usedAccess
    if (!ok) {
      refreshing ??= refreshTokens().finally(() => {
        refreshing = null
      })
      ok = await refreshing
    }
    if (ok) {
      try {
        res = await send(path, opts, tokenStore.access)
      } catch {
        throw new ApiError(0, 'network', 'Không kết nối được máy chủ. Kiểm tra mạng và thử lại.')
      }
    } else {
      tokenStore.clear()
      onSessionExpired?.()
      throw new ApiError(401, 'unauthorized', 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.')
    }
  }

  if (!res.ok) throw await toError(res)
  const body = (await res.json()) as ApiEnvelope<T>
  return body.result
}

export function errorMessage(err: unknown): string {
  if (err instanceof ApiError) return err.message
  if (err instanceof Error) return err.message
  return 'Đã có lỗi xảy ra.'
}
