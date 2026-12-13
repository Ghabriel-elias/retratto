import { useEffect, useState } from 'react'
import { api, type User } from '../lib/api'
import { emptyCode, RESEND_SECONDS } from '../lib/code'
import { CodeBoxes } from './CodeBoxes'
import { Spinner } from './Spinner'

/**
 * Accounts made with e-mail and password must confirm the e-mail before using the studio or buying credits.
 * Google accounts never see this: Google has already confirmed the address. Fits one screen on any device.
 */
export function ConfirmEmailScreen({ user, onDone }: { user: User; onDone: (user: User, free: boolean) => void }) {
  const [digits, setDigits] = useState(emptyCode)
  const [focusKey, setFocusKey] = useState(0)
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

  async function verify(code: string) {
    setBusy(true)
    setError('')
    try {
      const r = await api.verifyEmail(code)
      onDone(r.user, r.free_photo)
    } catch (err) {
      setError((err as Error).message)
      setDigits(emptyCode())
      setBusy(false)
      setFocusKey((k) => k + 1)
    }
  }

  async function resend() {
    setSending(true)
    setSent(null)
    setError('')
    try {
      const r = await api.resendCode()
      setDigits(emptyCode())
      setSent(r.code_sent ? { ok: true, text: 'Código reenviado.' } : { ok: false, text: 'Não deu para enviar agora. Tente em alguns minutos.' })
      setWait(RESEND_SECONDS)
    } catch (err) {
      setSent({ ok: false, text: (err as Error).message })
    } finally {
      setSending(false)
    }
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

        <div className="mt-6 short:mt-4">
          <CodeBoxes
            digits={digits}
            onChange={(d) => {
              setDigits(d)
              setError('')
            }}
            onComplete={verify}
            invalid={Boolean(error)}
            disabled={busy}
            focusKey={focusKey}
          />
        </div>

        <div className="mt-3 flex min-h-6 items-center justify-center text-sm font-medium" aria-live="polite">
          {busy ? (
            <span className="inline-flex items-center gap-2 text-muted">
              <Spinner label="Confirmando" /> Confirmando
            </span>
          ) : error ? (
            <span role="alert" className="text-[#991b1b]">
              {error}
            </span>
          ) : null}
        </div>

        <div className="mt-4 short:mt-3">
          <p className="mb-2 text-sm text-muted">Não chegou? Confira o spam ou peça outro código.</p>
          <button
            type="button"
            onClick={resend}
            disabled={sending || wait > 0}
            className="btn w-full bg-brand text-white hover:bg-brand-deep disabled:cursor-default disabled:opacity-60"
          >
            {sending ? (
              <Spinner label="Enviando" />
            ) : wait > 0 ? (
              <span className="tabular-nums">Reenviar código em {wait} s</span>
            ) : (
              'Reenviar código'
            )}
          </button>
          {sent && (
            <p role="status" className={`mt-3 inline-flex items-center gap-1.5 text-sm font-medium ${sent.ok ? 'text-[#1d6b37]' : 'text-[#991b1b]'}`}>
              {sent.ok && (
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden className="size-4 shrink-0">
                  <path d="M5 10.5l3.2 3.2L15 6.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
              {sent.text}
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
