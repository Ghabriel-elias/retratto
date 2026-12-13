import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, type User } from '../lib/api'
import { useAuth } from '../lib/auth'
import { Spinner } from './Spinner'

const RESEND_SECONDS = 60

/**
 * Accounts made with e-mail and password must confirm the e-mail before using the studio or buying credits.
 * Google accounts never see this: Google has already confirmed the address. Fits one screen on any device.
 */
export function ConfirmEmailScreen({ user, onDone }: { user: User; onDone: (user: User, free: boolean) => void }) {
  const { signOut } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<{ ok: boolean; text: string } | null>(null)
  const [wait, setWait] = useState(0)

  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    try {
      const r = await api.verifyEmail(code)
      onDone(r.user, r.free_photo)
    } catch (err) {
      setError((err as Error).message)
      setBusy(false)
    }
  }

  async function resend() {
    setSending(true)
    setSent(null)
    setError('')
    try {
      const r = await api.resendCode()
      setCode('')
      setSent(
        r.code_sent
          ? { ok: true, text: 'Código novo enviado. Pode levar 1 minuto; confira também o spam.' }
          : { ok: false, text: 'Não conseguimos enviar o e-mail agora. Tente mais tarde ou entre com o Google, que confirma na hora.' },
      )
      setWait(RESEND_SECONDS)
    } catch (err) {
      setSent({ ok: false, text: (err as Error).message })
    } finally {
      setSending(false)
    }
  }

  async function switchToGoogle() {
    await signOut()
    navigate('/entrar?modo=entrar')
  }

  return (
    <div className="grid min-h-[calc(100dvh-4.5rem)] place-items-center bg-[#f5f9fc] px-5 py-6">
      <div className="rise w-full max-w-md rounded-3xl bg-white p-6 text-center shadow-[0_24px_60px_-36px_rgb(3_30_50/0.5)] ring-1 ring-line sm:p-8 short:p-6">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand-deep short:size-12" aria-hidden>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="size-7">
            <rect x="3" y="5" width="18" height="14" rx="2.5" />
            <path d="M3.5 7l8.5 6 8.5-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h1 className="display mt-4 text-[clamp(30px,6vw,40px)] short:mt-3">Confirme seu e-mail</h1>
        <p className="mt-2 text-muted short:text-sm">
          Enviamos um código de 6 dígitos para
          <b className="block font-semibold text-ink [overflow-wrap:anywhere]">{user.email}</b>
          Digite abaixo para liberar sua foto grátis.
        </p>

        <form onSubmit={submit} className="mt-6 short:mt-4">
          <input
            aria-label="Código de confirmação"
            inputMode="numeric"
            autoComplete="one-time-code"
            autoFocus
            maxLength={6}
            value={code}
            onChange={(e) => {
              setCode(e.target.value.replace(/\D/g, ''))
              setError('')
            }}
            placeholder="000000"
            className="field text-center text-2xl font-semibold tracking-[0.5em] placeholder:text-line"
          />
          {error && (
            <p role="alert" className="mt-2 text-sm font-medium text-[#991b1b]">
              {error}
            </p>
          )}
          <button disabled={busy || code.length !== 6} className="btn mt-3 w-full bg-brand text-white hover:bg-brand-deep disabled:opacity-50">
            {busy ? <Spinner label="Confirmando" /> : 'Confirmar e-mail'}
          </button>
        </form>

        <div className="mt-5 border-t border-line pt-4 short:mt-4">
          <p className="text-sm text-muted">
            Não chegou?{' '}
            <button
              type="button"
              onClick={resend}
              disabled={sending || wait > 0}
              className="inline-flex items-center gap-1.5 font-semibold text-brand hover:underline disabled:cursor-default disabled:text-muted disabled:no-underline"
            >
              {sending ? (
                <>
                  <Spinner label="Enviando" /> Enviando
                </>
              ) : wait > 0 ? (
                `Reenviar em ${wait} s`
              ) : (
                'Enviar de novo'
              )}
            </button>
          </p>
          {sent && (
            <p role="status" className={`mt-2 rounded-xl px-3 py-2 text-sm font-medium ${sent.ok ? 'bg-[#ecfdf3] text-[#1d6b37]' : 'bg-[#fef2f2] text-[#991b1b]'}`}>
              {sent.text}
            </p>
          )}
          <button type="button" onClick={switchToGoogle} className="mt-3 text-sm text-muted hover:text-ink">
            Prefere o Google? <span className="font-semibold text-brand">Entrar com o Google</span> confirma na hora.
          </button>
        </div>
      </div>
    </div>
  )
}
