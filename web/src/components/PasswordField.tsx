import { useState } from 'react'

/** A password input with the eye button that shows or hides what was typed. */
export function PasswordField({
  id,
  value,
  onChange,
  isNew,
  className = '',
}: {
  id: string
  value: string
  onChange: (v: string) => void
  isNew: boolean
  className?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div className="relative">
      <input
        id={id}
        className={`field pr-12 ${className}`}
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
