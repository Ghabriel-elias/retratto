export const API_URL = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? 'http://127.0.0.1:8123'
export const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined

const TOKEN_KEY = 'retratto.token'

export type User = { id: number; name: string; email: string; credits: number }
export type Style = { id: string; name: string; description: string }
export type Photo = { id: number; style: string; created_at: string; expires_at: string }

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')
  const token = tokenStore.get()
  if (token) headers.set('Authorization', `Bearer ${token}`)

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

type AuthResponse = { token: string; user: User }

export const api = {
  wake: () => fetch(`${API_URL}/up`).catch(() => undefined),
  register: (name: string, email: string, password: string) =>
    request<AuthResponse>('/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
  login: (email: string, password: string) =>
    request<AuthResponse>('/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  google: (credential: string) =>
    request<AuthResponse>('/auth/google', { method: 'POST', body: JSON.stringify({ credential }) }),
  me: () => request<{ user: User }>('/me'),
  logout: () => request('/logout', { method: 'POST' }),
  deleteAccount: () => request('/me', { method: 'DELETE' }),
  styles: () => request<{ styles: Style[] }>('/styles'),
  photos: () => request<{ photos: Photo[] }>('/photos'),
  generate: (selfies: File[], styles: string[]) => {
    const form = new FormData()
    selfies.forEach((f) => form.append('selfies[]', f))
    styles.forEach((s) => form.append('styles[]', s))
    form.append('consent', '1')
    return request<{ photos: Photo[]; failed: string[]; user: User }>('/photos', { method: 'POST', body: form })
  },
  deletePhoto: (id: number) => request(`/photos/${id}`, { method: 'DELETE' }),
  photoBlob: async (id: number) => {
    const res = await fetch(`${API_URL}/api/photos/${id}/image`, {
      headers: { Authorization: `Bearer ${tokenStore.get()}` },
    })
    if (!res.ok) throw new ApiError('Foto indisponível.', res.status)
    return res.blob()
  },
}
