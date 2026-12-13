export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://127.0.0.1:8123'
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

const TOKEN_KEY = 'retratto.token'
const DEVICE_KEY = 'retratto.device'

// A random id this browser keeps, so the free photo goes to one account per device.
function deviceId() {
  let id = localStorage.getItem(DEVICE_KEY)
  if (!id) {
    id = crypto.randomUUID()
    localStorage.setItem(DEVICE_KEY, id)
  }
  return id
}

export type User = { id: number; name: string; email: string; credits: number; email_verified: boolean }
// A photo style is an occasion plus one of its backgrounds, outfits and expressions (first option = default).
export type Occasion = { id: string; name: string; description: string; backgrounds: string[]; outfits: string[]; expressions: string[] }
type Names = Record<string, { name: string }>
export type Catalog = { max_per_order: number; occasions: Occasion[]; backgrounds: Names; outfits: Names; expressions: Names }
export type Choice = { occasion: string; background: string; outfit: string; expression: string }
export type Photo = { id: number; style: string; label: string; created_at: string; expires_at: string }
export type Package = { id: string; name: string; credits: number; price: number }
export type Plans = { packages: Package[]; available: boolean }
export type Payment = {
  id: number
  package: string
  credits: number
  amount: number
  status: 'pending' | 'approved' | 'expired' | 'rejected' | 'cancelled' | 'failed' | string
  qr_code: string | null
  qr_code_base64: string | null
  expires_at: string | null
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export const tokenStore = {
  // No storage while the build prerenders pages: nobody is signed in there.
  get: () => (typeof localStorage === 'undefined' ? null : localStorage.getItem(TOKEN_KEY)),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)
  headers.set('X-Device', deviceId())

  let res: Response
  try {
    res = await fetch(`${API_URL}/api${path}`, { ...init, headers })
  } catch {
    throw new ApiError('Não foi possível falar com o servidor. Tente de novo em instantes.', 0)
  }

  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const firstError = data.errors ? (Object.values(data.errors)[0] as string[])[0] : undefined
    throw new ApiError(firstError ?? data.message ?? 'Algo deu errado.', res.status)
  }
  return data as T
}

type AuthResponse = { token: string; user: User; code_sent?: boolean; free_photo?: boolean }

export const api = {
  wake: () => fetch(`${API_URL}/up`, { mode: 'no-cors' }).catch(() => undefined),
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: (email: string, password: string) => request<AuthResponse>('/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  google: (credential: string) => request<AuthResponse>('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  forgotPassword: (email: string) => request<{ ok: boolean }>('/password/forgot', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (email: string, code: string, password: string) =>
    request<AuthResponse>('/password/reset', { method: 'POST', body: JSON.stringify({ email, code, password }) }),
  me: () => request<{ user: User }>('/me'),
  verifyEmail: (code: string) => request<{ user: User; free_photo: boolean }>('/email/verify', { method: 'POST', body: JSON.stringify({ code }) }),
  resendCode: () => request<{ code_sent: boolean }>('/email/resend', { method: 'POST' }),
  logout: () => request('/logout', { method: 'POST', keepalive: true }),
  deleteAccount: () => request('/me', { method: 'DELETE' }),
  styles: () => request<Catalog>('/styles'),
  photos: () => request<{ photos: Photo[] }>('/photos'),
  generate: (selfies: File[], choices: Choice[]) => {
    const form = new FormData()
    selfies.forEach((f) => form.append('selfies[]', f))
    choices.forEach((c, i) => {
      for (const [k, v] of Object.entries(c)) form.append(`styles[${i}][${k}]`, v)
    })
    form.append('consent', '1')
    return request<{ photos: Photo[]; failed: string[]; user: User }>('/photos', { method: 'POST', body: form })
  },
  deletePhoto: (id: number) => request(`/photos/${id}`, { method: 'DELETE' }),
  plans: () => request<Plans>('/plans'),
  buy: (pkg: string) => request<{ payment: Payment }>('/payments', { method: 'POST', body: JSON.stringify({ package: pkg }) }),
  payment: (id: number) => request<{ payment: Payment; user: User }>(`/payments/${id}`),
  photoBlob: async (id: number) => {
    const res = await fetch(`${API_URL}/api/photos/${id}/image`, {
      headers: { Authorization: `Bearer ${tokenStore.get()}` },
    })
    if (!res.ok) throw new ApiError('Foto indisponível.', res.status)
    return res.blob()
  },
}
