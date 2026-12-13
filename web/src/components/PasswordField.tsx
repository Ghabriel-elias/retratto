import { useState } from 'react'

const check = (
  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden className="size-3.5 shrink-0">
    <path d="M5 10.5l3.2 3.2L15 6.8" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

/** "mínimo de 8 caracteres", turning green with a check once the password is long enough. */
export function MinLength({ value }: { value: string }) {
  const ok = value.length >= 8
  return (
    <span className={`inline-flex items-center gap-1 font-normal ${ok ? 'font-semibold text-[#1d6b37]' : 'text-muted'}`}>
      {ok && check}
      mínimo de 8 caracteres
    </span>
  )
}

/** Live answer under the confirmation field: whether both passwords are the same, as the person types. */
export function PasswordMatch({ password, confirm }: { password: string; confirm: string }) {
  if (!confirm) return null
  const same = confirm === password
  return (
    <p aria-live="polite" className={`mt-1.5 inline-flex items-center gap-1 text-sm font-semibold ${same ? 'text-[#1d6b37]' : 'text-[#991b1b]'}`}>
      {same && check}
      {same ? 'As senhas são iguais' : 'As senhas não são iguais'}
    </p>
  )
}

/** A password input with the eye button that shows or hides what was typed. */
export function PasswordField({
  id,
  value,
  onChange,
  isNew,
  tone,
  className = '',
}: {
  id: string
  value: string
  onChange: (v: string) => void
  isNew: boolean
  /** Colours the border while typing: green when the value is right, red when it is not. */
  tone?: 'ok' | 'bad'
  className?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        id={id}
        className={`field pr-12 ${className}`}
        style={tone ? { borderColor: tone === 'ok' ? '#22a06b' : '#f87171' } : undefined}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
        minLength={isNew ? 8 : undefined}
        autoComplete={isNew ? 'new-password' : 'current-password'}
      />
      <button
        type="button"
        onClick={() => setShow((v) => !v)}
        className="absolute inset-y-0 right-0 grid w-12 place-items-center text-muted hover:text-ink"
        aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}
        title={show ? 'Ocultar senha' : 'Mostrar senha'}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="size-5">
          <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12z" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="3" />
          {show && <path d="M4 20L20 4" strokeLinecap="round" />}
        </svg>
      </button>
    </div>
  )
}
