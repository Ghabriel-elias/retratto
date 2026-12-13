import { useEffect, useState, type FormEvent } from 'react'
import { api, type User } from '../lib/api'
import { CODE_DIGITS, emptyCode, RESEND_SECONDS } from '../lib/code'
import { CodeBoxes } from './CodeBoxes'
import { MinLength, PasswordField, PasswordMatch } from './PasswordField'
import { Spinner } from './Spinner'

/**
 * "Esqueci minha senha", inside the login column: first the e-mail, then the code that arrived plus the new password.
 * Saving signs in right away.
 */
export function ResetPassword({
  initialEmail,
  onBack,
  onDone,
}: {
  initialEmail: string
  onBack: () => void
  onDone: (token: string, user: User) => void
}) {
  const [step, setStep] = useState<'email' | 'code'>('email')
  const [email, setEmail] = useState(initialEmail)
  const [digits, setDigits] = useState(emptyCode)
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [codeError, setCodeError] = useState(false)
  const [focusKey, setFocusKey] = useState(0)
  const [wait, setWait] = useState(0)
  const [resent, setResent] = useState(false)

  useEffect(() => {
    if (!wait) return
    const t = setTimeout(() => setWait((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [wait])

  async function sendCode(e?: FormEvent) {
    e?.preventDefault()
    setError('')
    setBusy(true)
    try {
      await api.forgotPassword(email)
      if (step === 'code') setResent(true)
      setStep('code')
      setDigits(emptyCode())
      setWait(RESEND_SECONDS)
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    const code = digits.join('')
    if (code.length !== CODE_DIGITS) {
      setCodeError(true)
      setError('Digite os 6 números do código.')
      setFocusKey((k) => k + 1)
      return
    }
    if (password !== confirm) return setError('As senhas não são iguais.')
    setError('')
    setBusy(true)
    try {
      const r = await api.resetPassword(email, code, password)
      onDone(r.token, r.user)
    } catch (err) {
      const message = (err as Error).message
      setError(message)
      if (message.includes('ódigo')) {
        setCodeError(true)
        setDigits(emptyCode())
        setFocusKey((k) => k + 1)
      }
      setBusy(false)
    }
  }

  return (
    <div className="rise">
      <button type="button" onClick={onBack} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand hover:underline">
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-4">
          <path d="M12 5l-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Voltar para entrar
      </button>

      {step === 'email' ? (
        <>
          <h1 className="display mt-6 text-[44px] short:mt-4 short:text-[36px] tiny:mt-3 tiny:text-[30px]">Esqueceu a senha?</h1>
          <p className="mt-1 text-muted short:text-sm">Digite seu e-mail e enviamos um código para você criar uma senha nova.</p>
          <form onSubmit={sendCode} className="mt-7 space-y-4 short:mt-5 short:space-y-3">
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium">E-mail</span>
              <input
                className="field"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoFocus
                autoComplete="email"
              />
            </label>
            {error && <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand-deep">{error}</p>}
            <button disabled={busy} className="btn w-full bg-brand text-white hover:bg-brand-deep disabled:opacity-60">
              {busy ? <Spinner label="Enviando" /> : 'Enviar código'}
            </button>
          </form>
        </>
      ) : (
        <>
          <h1 className="display mt-6 text-[44px] short:mt-4 short:text-[36px] tiny:mt-3 tiny:text-[30px]">Crie uma senha nova</h1>
          <p className="mt-1 text-muted short:text-sm">
            Se houver uma conta com <b className="font-semibold text-ink [overflow-wrap:anywhere]">{email}</b>, o código chega em instantes. Confira
            também o spam.
          </p>
          <form onSubmit={save} className="mt-6 space-y-4 short:mt-4 short:space-y-3">
            <div>
              <span className="mb-1.5 block text-sm font-medium">Código</span>
              <CodeBoxes
                digits={digits}
                onChange={(d) => {
                  setDigits(d)
                  setCodeError(false)
                  setError('')
                }}
                onComplete={() => document.getElementById('new-password')?.focus()}
                invalid={codeError}
                disabled={busy}
                focusKey={focusKey}
              />
            </div>
            <div>
              <label htmlFor="new-password" className="mb-1.5 flex justify-between text-sm font-medium">
                Senha nova
                <MinLength value={password} />
              </label>
              <PasswordField id="new-password" value={password} onChange={setPassword} isNew />
            </div>
            <div>
              <label htmlFor="new-password-confirm" className="mb-1.5 block text-sm font-medium">
                Confirme a senha nova
              </label>
              <PasswordField
                id="new-password-confirm"
                value={confirm}
                onChange={(v) => {
                  setConfirm(v)
                  setError('')
                }}
                isNew
                tone={confirm ? (confirm === password ? 'ok' : 'bad') : undefined}
              />
              <PasswordMatch password={password} confirm={confirm} />
            </div>
            {error && <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand-deep">{error}</p>}
            <button disabled={busy} className="btn w-full bg-brand text-white hover:bg-brand-deep disabled:opacity-60">
              {busy ? <Spinner label="Salvando" /> : 'Salvar e entrar'}
            </button>
          </form>
          <p className="mt-4 text-center text-sm text-muted" aria-live="polite">
            {resent && wait > 0 ? (
              <span className="font-medium text-[#1d6b37]">✓ Código reenviado.</span>
            ) : (
              'Não chegou?'
            )}{' '}
            <button
              type="button"
              onClick={() => sendCode()}
              disabled={busy || wait > 0}
              className="font-bold text-brand hover:underline disabled:cursor-default disabled:font-semibold disabled:text-muted disabled:no-underline"
            >
              {wait > 0 ? <span className="tabular-nums">Reenviar em {wait} s</span> : 'Reenviar código'}
            </button>
          </p>
        </>
      )}
    </div>
  )
}
