import { useEffect, useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { api, type User } from '../lib/api'
import { Spinner } from './Spinner'

const DIGITS = 6
const RESEND_SECONDS = 60

/**
 * Accounts made with e-mail and password must confirm the e-mail before using the studio or buying credits.
 * Google accounts never see this: Google has already confirmed the address. Fits one screen on any device.
 */
export function ConfirmEmailScreen({ user, onDone }: { user: User; onDone: (user: User, free: boolean) => void }) {
  const [digits, setDigits] = useState<string[]>(() => Array(DIGITS).fill(''))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState<{ ok: boolean; text: string } | null>(null)
  const [wait, setWait] = useState(0)
  const boxes = useRef<(HTMLInputElement | null)[]>([])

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
      setDigits(Array(DIGITS).fill(''))
      setBusy(false)
      // The boxes are disabled while checking; focus once they are enabled again.
      setTimeout(() => boxes.current[0]?.focus())
    }
  }

  // Writes digits starting at a box (typing one, or pasting all six) and confirms as soon as the code is complete.
  function fill(at: number, text: string) {
    const typed = text.replace(/\D/g, '').slice(0, DIGITS - at).split('')
    if (!typed.length) return
    const next = [...digits]
    typed.forEach((d, i) => (next[at + i] = d))
    setDigits(next)
    setError('')
    const code = next.join('')
    if (code.length === DIGITS) {
      boxes.current[DIGITS - 1]?.blur()
      verify(code)
    } else {
      boxes.current[Math.min(at + typed.length, DIGITS - 1)]?.focus()
    }
  }

  function onKey(i: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault()
      const next = [...digits]
      if (next[i]) next[i] = ''
      else if (i > 0) {
        next[i - 1] = ''
        boxes.current[i - 1]?.focus()
      }
      setDigits(next)
    } else if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus()
    else if (e.key === 'ArrowRight' && i < DIGITS - 1) boxes.current[i + 1]?.focus()
  }

  function onPaste(i: number, e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    fill(i, e.clipboardData.getData('text'))
  }

  async function resend() {
    setSending(true)
    setSent(null)
    setError('')
    try {
      const r = await api.resendCode()
      setDigits(Array(DIGITS).fill(''))
      setSent(r.code_sent ? { ok: true, text: 'Código reenviado. Confira também o spam.' } : { ok: false, text: 'Não deu para enviar agora. Tente em alguns minutos.' })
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

        <fieldset disabled={busy} className="mt-6 short:mt-4">
          <legend className="sr-only">Código de confirmação</legend>
          <div className="mx-auto flex max-w-sm justify-center gap-1.5 sm:gap-2.5">
            {digits.map((d, i) => (
              <input
                key={i}
                ref={(el) => {
                  boxes.current[i] = el
                }}
                aria-label={`Dígito ${i + 1} de ${DIGITS}`}
                inputMode="numeric"
                autoComplete={i === 0 ? 'one-time-code' : 'off'}
                autoFocus={i === 0}
                maxLength={DIGITS}
                value={d}
                onChange={(e) => {
                  // The box selects its digit on focus, so typing replaces it; keep only what is new.
                  const v = e.target.value
                  if (!v) return setDigits(digits.map((x, j) => (j === i ? '' : x)))
                  fill(i, d && v.length === 2 ? v.replace(d, '') || d : v)
                }}
                onKeyDown={(e) => onKey(i, e)}
                onPaste={(e) => onPaste(i, e)}
                onFocus={(e) => e.target.select()}
                className={`h-12 w-full max-w-14 min-w-0 flex-1 rounded-xl border-[1.5px] bg-white text-center text-2xl font-semibold transition outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:opacity-60 sm:h-14 ${
                  error ? 'border-[#f87171]' : d ? 'border-brand/50' : 'border-line'
                }`}
              />
            ))}
          </div>
        </fieldset>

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

        <div className="mt-4 border-t border-line pt-5 short:mt-3 short:pt-4">
          <p className="text-sm text-muted">Não recebeu o código?</p>
          <button
            type="button"
            onClick={resend}
            disabled={sending || wait > 0}
            className="btn mt-2 min-h-10 bg-white px-5 text-sm text-brand ring-1 ring-line hover:ring-brand/40 disabled:cursor-default disabled:text-muted disabled:hover:ring-line"
          >
            {sending ? (
              <>
                <Spinner label="Enviando" /> Enviando
              </>
            ) : wait > 0 ? (
              <span className="tabular-nums">Reenviar em {wait} s</span>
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
