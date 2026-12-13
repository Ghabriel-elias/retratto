import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import type { Catalog } from '../lib/api'
import { examplePhoto, type ExamplePerson } from '../lib/examples'

// Pieces of the studio's order builder, shared with the demo on the home page so both show the same thing.

// Example picture for each occasion card; occasions without one get an icon tile.
const OCCASION_EXAMPLE: Record<string, ExamplePerson> = {
  linkedin: 'ana',
  '3x4': 'joao',
  formatura: 'ana',
  casual: 'joao',
  estudio: 'ana',
  saude: 'joao',
  advocacia: 'joao',
  imoveis: 'ana',
  beleza: 'ana',
  palestra: 'joao',
  tecnologia: 'joao',
  gastronomia: 'ana',
  educacao: 'ana',
  fitness: 'joao',
  agro: 'joao',
}

export function OccasionPicture({ id }: { id: string }) {
  const person = OCCASION_EXAMPLE[id]
  if (person) return <img src={examplePhoto(person, id)} alt="" className="aspect-[3/4] w-full rounded-lg object-cover" />
  return (
    <span className="grid aspect-[3/4] w-full place-items-center rounded-lg bg-brand-soft text-brand">
      <svg viewBox="0 0 24 24" className="w-1/2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        <path d="M12 6v12M6 12h12" />
        <rect x="3" y="3" width="18" height="18" rx="5" />
      </svg>
    </span>
  )
}

export function Pick({
  label,
  value,
  options,
  names,
  onChange,
}: {
  label: string
  value: string
  options: string[]
  names: Catalog['backgrounds']
  onChange: (v: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const id = useId()
  const name = (v: string) => names[v]?.name ?? v

  useEffect(() => {
    if (!open) return
    const close = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  function show() {
    setActive(Math.max(0, options.indexOf(value)))
    setOpen(true)
  }

  function choose(v: string) {
    onChange(v)
    setOpen(false)
    buttonRef.current?.focus()
  }

  function onKey(e: KeyboardEvent) {
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show()
      }
      return
    }
    if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault()
      setOpen(false)
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.min(options.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))))
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      choose(options[active])
    }
  }

  return (
    <div ref={ref} className="relative">
      <span id={`${id}-label`} className="mb-1 block text-xs font-medium text-muted">
        {label}
      </span>
      {options.length === 1 ? (
        <span className="flex min-h-11 items-center rounded-xl bg-white px-3.5 text-sm font-medium ring-1 ring-line">{name(value)}</span>
      ) : (
        <>
          <button
            ref={buttonRef}
            type="button"
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-labelledby={`${id}-label ${id}-value`}
            onClick={() => (open ? setOpen(false) : show())}
            onKeyDown={onKey}
            className={`flex min-h-11 w-full items-center justify-between gap-3 rounded-xl bg-white pr-3 pl-3.5 text-left text-sm font-medium transition focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-sun ${
              open ? 'ring-2 ring-brand' : 'ring-1 ring-line hover:ring-[#bcd3e3]'
            }`}
          >
            <span id={`${id}-value`} className="truncate">
              {name(value)}
            </span>
            <svg
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
              className={`size-4 shrink-0 transition-transform duration-200 ${open ? 'rotate-180 text-brand' : 'text-muted'}`}
            >
              <path d="M5.5 8l4.5 4.5L14.5 8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
          {open && (
            <ul
              role="listbox"
              aria-labelledby={`${id}-label`}
              className="pop absolute inset-x-0 top-full z-30 mt-1.5 max-h-64 overflow-auto rounded-xl bg-white p-1.5 shadow-[0_14px_34px_-14px_rgb(3_30_50/0.4)] ring-1 ring-line"
            >
              {options.map((o, i) => (
                <li
                  key={o}
                  role="option"
                  aria-selected={o === value}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(o)}
                  className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition-colors ${i === active ? 'bg-brand-soft/70' : ''} ${
                    o === value ? 'font-semibold text-brand-deep' : 'text-ink'
                  }`}
                >
                  {name(o)}
                  {o === value && (
                    <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden className="size-4 shrink-0">
                      <path d="M4.5 10.5l3.5 3.5 7.5-8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  )
}

// The die on the Aleatório button; it rolls again every time `rolls` changes.
export function DiceIcon({ rolls }: { rolls?: number }) {
  return (
    <svg key={rolls ?? 0} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden className={`size-[18px] ${rolls ? 'roll' : ''}`}>
      <rect x="3.5" y="3.5" width="13" height="13" rx="3" />
      <circle cx="7.3" cy="7.3" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12.7" cy="7.3" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="10" cy="10" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="7.3" cy="12.7" r="0.9" fill="currentColor" stroke="none" />
      <circle cx="12.7" cy="12.7" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  )
}
