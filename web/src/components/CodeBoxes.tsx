import { useEffect, useRef, type ClipboardEvent, type KeyboardEvent } from 'react'
import { CODE_DIGITS } from '../lib/code'

/**
 * Six boxes for an e-mail code: typing jumps to the next box, Backspace goes back, the arrows move, and pasting
 * fills them all. `onComplete` runs as soon as the sixth digit is in. Changing `focusKey` puts the cursor back in the first box.
 */
export function CodeBoxes({
  digits,
  onChange,
  onComplete,
  invalid = false,
  disabled = false,
  focusKey = 0,
}: {
  digits: string[]
  onChange: (digits: string[]) => void
  onComplete?: (code: string) => void
  invalid?: boolean
  disabled?: boolean
  focusKey?: number
}) {
  const boxes = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    // Disabled boxes can't take focus; wait a tick for them to be enabled again.
    const t = setTimeout(() => boxes.current[0]?.focus())
    return () => clearTimeout(t)
  }, [focusKey])

  // Writes digits starting at a box (typing one, or pasting all six).
  function fill(at: number, text: string) {
    const typed = text.replace(/\D/g, '').slice(0, CODE_DIGITS - at).split('')
    if (!typed.length) return
    const next = [...digits]
    typed.forEach((d, i) => (next[at + i] = d))
    onChange(next)
    const code = next.join('')
    if (code.length === CODE_DIGITS) {
      boxes.current[CODE_DIGITS - 1]?.blur()
      onComplete?.(code)
    } else {
      boxes.current[Math.min(at + typed.length, CODE_DIGITS - 1)]?.focus()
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
      onChange(next)
    } else if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus()
    else if (e.key === 'ArrowRight' && i < CODE_DIGITS - 1) boxes.current[i + 1]?.focus()
  }

  function onPaste(i: number, e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault()
    fill(i, e.clipboardData.getData('text'))
  }

  return (
    <fieldset disabled={disabled}>
      <legend className="sr-only">Código de 6 dígitos</legend>
      <div className="mx-auto flex max-w-sm justify-center gap-1.5 sm:gap-2.5">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el
            }}
            aria-label={`Dígito ${i + 1} de ${CODE_DIGITS}`}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={CODE_DIGITS}
            value={d}
            onChange={(e) => {
              // The box selects its digit on focus, so typing replaces it; keep only what is new.
              const v = e.target.value
              if (!v) return onChange(digits.map((x, j) => (j === i ? '' : x)))
              fill(i, d && v.length === 2 ? v.replace(d, '') || d : v)
            }}
            onKeyDown={(e) => onKey(i, e)}
            onPaste={(e) => onPaste(i, e)}
            onFocus={(e) => e.target.select()}
            className={`h-12 w-full max-w-14 min-w-0 flex-1 rounded-xl border-[1.5px] bg-white text-center text-2xl font-semibold transition outline-none focus:border-brand focus:ring-4 focus:ring-brand/15 disabled:opacity-60 sm:h-14 ${
              invalid ? 'border-[#f87171]' : d ? 'border-brand/50' : 'border-line'
            }`}
          />
        ))}
      </div>
    </fieldset>
  )
}
