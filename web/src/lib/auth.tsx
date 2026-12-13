import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { api, tokenStore, type ApiError, type User } from './api'
import { queryClient } from './queries'

type AuthState = {
  user: User | null
  loading: boolean
  signIn: (token: string, user: User) => void
  signOut: () => Promise<void>
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(tokenStore.get()))

  useEffect(() => {
    if (!tokenStore.get()) return
    // Only a rejected token signs out. No signal or the API still waking up gets two more tries a few seconds
    // apart (the page keeps its loading state meanwhile), and the session is never thrown away for it.
    const load = async () => {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          setUser((await api.me()).user)
          return
        } catch (e) {
          if ((e as ApiError).status === 401) return tokenStore.clear()
          await new Promise((r) => setTimeout(r, 3000))
        }
      }
    }
    load().finally(() => setLoading(false))
  }, [])

  // Coming back to the tab reloads the account, so a balance changed elsewhere (a Pix paid on the phone,
  // photos made in another tab) never stays stale on screen.
  const lastSync = useRef(0)
  useEffect(() => {
    const sync = () => {
      if (document.visibilityState !== 'visible' || !tokenStore.get() || Date.now() - lastSync.current < 10_000) return
      lastSync.current = Date.now()
      api
        .me()
        .then((r) => setUser(r.user))
        .catch(() => undefined)
    }
    window.addEventListener('focus', sync)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.removeEventListener('focus', sync)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])

  const signIn = useCallback((token: string, u: User) => {
    tokenStore.set(token)
    queryClient.clear()
    setUser(u)
  }, [])

  // Leaving is instant: the token is revoked on the server in the background (the request already carries it).
  const signOut = useCallback(async () => {
    api.logout().catch(() => undefined)
    tokenStore.clear()
    // Another account may sign in next on this browser: drop everything cached for this one.
    queryClient.clear()
    setUser(null)
  }, [])

  const value = useMemo(() => ({ user, loading, signIn, signOut, setUser }), [user, loading, signIn, signOut])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
