import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { api, GOOGLE_CLIENT_ID } from '../lib/api'
import { useAuth } from '../lib/auth'

type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

export function Login() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState<'entrar' | 'criar'>('criar')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const googleRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const clientId = GOOGLE_CLIENT_ID
    if (!clientId || !googleRef.current) return
    const el = googleRef.current
    const render = () => {
      window.google!.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setError('')
          try {
            const r = await api.google(credential)
            signIn(r.token, r.user)
            navigate('/estudio')
          } catch (e) {
            setError((e as Error).message)
          }
        },
      })
      window.google!.accounts.id.renderButton(el, { theme: 'outline', size: 'large', width: 320, text: 'continue_with', locale: 'pt-BR' })
    }
    if (window.google) return render()
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = render
    document.head.appendChild(script)
  }, [signIn, navigate])

  if (user) return <Navigate to="/estudio" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      const r = mode === 'criar' ? await api.register(name, email, password) : await api.login(email, password)
      signIn(r.token, r.user)
      navigate('/estudio')
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const input = 'w-full rounded-lg border border-black/10 bg-white px-3.5 py-2.5 outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100'

  return (
    <div className="mx-auto max-w-sm px-5 py-14">
      <h1 className="text-center text-2xl font-bold tracking-tight">
        {mode === 'criar' ? 'Crie sua conta e ganhe 5 fotos' : 'Entrar'}
      </h1>

      {GOOGLE_CLIENT_ID && (
        <>
          <div ref={googleRef} className="mt-7 flex justify-center" />
          <div className="my-6 flex items-center gap-3 text-xs text-black/40">
            <span className="h-px flex-1 bg-black/10" /> ou com e-mail <span className="h-px flex-1 bg-black/10" />
          </div>
        </>
      )}

      <form onSubmit={submit} className={`space-y-3 ${GOOGLE_CLIENT_ID ? '' : 'mt-7'}`}>
        {mode === 'criar' && (
          <input className={input} placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} required maxLength={100} />
        )}
        <input className={input} type="email" placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
        <input
          className={input}
          type="password"
          placeholder={mode === 'criar' ? 'Senha (mínimo 8 caracteres)' : 'Senha'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={mode === 'criar' ? 8 : undefined}
          autoComplete={mode === 'criar' ? 'new-password' : 'current-password'}
        />
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="w-full rounded-lg bg-brand-600 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:opacity-60">
          {busy ? 'Aguarde…' : mode === 'criar' ? 'Criar conta' : 'Entrar'}
        </button>
      </form>

      <p className="mt-5 text-center text-sm text-black/60">
        {mode === 'criar' ? 'Já tem conta?' : 'Ainda não tem conta?'}{' '}
        <button className="font-medium text-brand-600 hover:underline" onClick={() => { setMode(mode === 'criar' ? 'entrar' : 'criar'); setError('') }}>
          {mode === 'criar' ? 'Entrar' : 'Criar conta'}
        </button>
      </p>
    </div>
  )
}
