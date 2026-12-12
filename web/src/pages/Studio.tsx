import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api, type Catalog, type Choice, type Occasion, type Photo, type User } from '../lib/api'
import { useAuth } from '../lib/auth'
import { examplePhoto, type ExamplePerson } from '../lib/examples'

const MAX_SELFIES = 3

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

// One combination in the order and how many photos of it to make (each one comes out a little different).
type Item = Choice & { key: number; qty: number; rolls?: number }
const totalOf = (list: Item[]) => list.reduce((n, it) => n + it.qty, 0)

export function Studio() {
  const { user, loading, setUser, signOut } = useAuth()
  const [catalog, setCatalog] = useState<Catalog>()
  const [photos, setPhotos] = useState<Photo[]>([])
  const [selfies, setSelfies] = useState<File[]>([])
  const [items, setItems] = useState<Item[]>([])
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState<string[]>([])
  const [message, setMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null)
  const [welcome, setWelcome] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null)

  useEffect(() => {
    if (!user) return
    api
      .styles()
      .then(setCatalog)
      .catch(() => undefined)
    api
      .photos()
      .then((r) => setPhotos(r.photos))
      .catch(() => undefined)
  }, [user])

  const previews = useMemo(() => selfies.map((f) => URL.createObjectURL(f)), [selfies])
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews])

  if (loading) return <p className="py-24 text-center text-muted">Carregando…</p>
  if (!user) return <Navigate to="/entrar" replace />

  const max = catalog?.max_per_order ?? 3
  const occasionOf = (id: string) => catalog?.occasions.find((o) => o.id === id)
  const combinations = catalog?.occasions.reduce((n, o) => n + o.backgrounds.length * o.outfits.length * o.expressions.length, 0) ?? 0
  const labelOf = (c: Choice) =>
    [occasionOf(c.occasion)?.name ?? c.occasion, catalog?.backgrounds[c.background]?.name, catalog?.outfits[c.outfit]?.name]
      .filter(Boolean)
      .join(' · ')

  const total = totalOf(items)
  const generating = busy.length > 0
  const notEnough = total > user.credits
  const missing = !selfies.length
    ? 'Adicione pelo menos 1 selfie.'
    : !items.length
      ? 'Escolha pelo menos 1 foto.'
      : !consent
        ? 'Marque a autorização.'
        : ''
  const canGenerate = !missing && !notEnough && !generating

  function addSelfies(files: FileList | null) {
    if (!files) return
    // Copy now: the input is cleared right after this call, which empties the live FileList
    // before React runs the updater below.
    const picked = Array.from(files)
    setSelfies((cur) => [...cur, ...picked].slice(0, MAX_SELFIES))
  }

  // An occasion card works as a toggle: on adds one photo of it, off takes it out of the order.
  // More photos of the same combination come from the + on the item itself.
  function toggle(o: Occasion) {
    setItems((cur) => {
      if (cur.some((it) => it.occasion === o.id)) return cur.filter((it) => it.occasion !== o.id)
      if (totalOf(cur) >= max) return cur
      return [
        ...cur,
        { key: Date.now() + Math.random(), qty: 1, occasion: o.id, background: o.backgrounds[0], outfit: o.outfits[0], expression: o.expressions[0] },
      ]
    })
  }

  // + adds one more photo of the item, − takes one away and, at the last one, removes the item.
  function changeQty(key: number, step: 1 | -1) {
    setItems((cur) => {
      if (step > 0 && totalOf(cur) >= max) return cur
      return cur.flatMap((it) => (it.key !== key ? [it] : it.qty + step < 1 ? [] : [{ ...it, qty: it.qty + step }]))
    })
  }

  function update(key: number, change: Partial<Choice>) {
    setItems((cur) => cur.map((it) => (it.key === key ? { ...it, ...change } : it)))
  }

  function shuffle(it: Item) {
    const o = occasionOf(it.occasion)
    if (!o) return
    const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]
    setItems((cur) =>
      cur.map((x) =>
        x.key === it.key
          ? { ...x, background: pick(o.backgrounds), outfit: pick(o.outfits), expression: pick(o.expressions), rolls: (x.rolls ?? 0) + 1 }
          : x,
      ),
    )
  }

  async function generate() {
    setBusy(items.flatMap((it) => Array<string>(it.qty).fill(labelOf(it))))
    setMessage(null)
    try {
      const r = await api.generate(
        selfies,
        items.flatMap(({ occasion, background, outfit, expression, qty }) => Array<Choice>(qty).fill({ occasion, background, outfit, expression })),
      )
      setUser(r.user)
      setPhotos((cur) => [...r.photos, ...cur])
      setItems([])
      setMessage(
        r.failed.length
          ? { kind: 'error', text: `Não deu para gerar: ${r.failed.join(', ')}. O crédito voltou para você.` }
          : { kind: 'ok', text: 'Prontas! Suas fotos estão logo abaixo.' },
      )
    } catch (e) {
      setMessage({ kind: 'error', text: (e as Error).message })
    } finally {
      setBusy([])
    }
  }

  async function removePhoto(id: number) {
    await api.deletePhoto(id).catch(() => undefined)
    setPhotos((cur) => cur.filter((p) => p.id !== id))
  }

  async function deleteAccount() {
    if (!window.confirm('Excluir sua conta e todas as fotos? Isso não pode ser desfeito.')) return
    await api.deleteAccount()
    await signOut()
  }

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-[clamp(36px,5vw,52px)]">Olá, {user.name.split(' ')[0]}</h1>
            <p className="mt-1 text-muted">Monte o pedido abaixo. Cada item vira uma foto.</p>
          </div>
          <div className="rounded-2xl bg-brand px-5 py-3 text-white">
            <span className="display text-3xl">{user.credits}</span>
            <span className="ml-2 text-sm text-white/85">{user.credits === 1 ? 'crédito restante' : 'créditos restantes'}</span>
          </div>
        </div>

        {!user.email_verified && (
          <ConfirmEmail
            email={user.email}
            onDone={(u, free) => {
              setUser(u)
              setWelcome(
                free
                  ? { kind: 'ok', text: 'E-mail confirmado! Sua foto grátis já está na conta: escolha o estilo que quiser e gere.' }
                  : {
                      kind: 'error',
                      text: 'E-mail confirmado. A foto grátis já foi usada neste aparelho ou nesta rede, então ela não entrou desta vez.',
                    },
              )
            }}
          />
        )}
        {welcome && (
          <p
            role="status"
            className={`develop mt-6 rounded-2xl px-5 py-4 font-medium ${welcome.kind === 'ok' ? 'bg-[#e5f5ea] text-[#1d6b37]' : 'bg-brand-soft text-brand-deep'}`}
          >
            {welcome.text}
          </p>
        )}

        <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
          <Panel
            n="1"
            title="Suas selfies"
            hint="Até 3 fotos de frente, com o rosto inteiro e boa luz. Evite óculos escuros e fotos tiradas de baixo."
          >
            <div className="grid grid-cols-3 gap-3">
              {previews.map((src, i) => (
                <div key={src} className="relative">
                  <div className="print">
                    <img src={src} alt={`Selfie ${i + 1}`} />
                  </div>
                  <button
                    onClick={() => setSelfies((cur) => cur.filter((_, j) => j !== i))}
                    className="absolute -top-2 -right-2 grid size-7 place-items-center rounded-full bg-ink text-sm text-white hover:bg-brand"
                    aria-label={`Remover selfie ${i + 1}`}
                  >
                    ✕
                  </button>
                </div>
              ))}
              {selfies.length < MAX_SELFIES && (
                <label className="grid aspect-[3/4] cursor-pointer place-items-center rounded-lg border-2 border-dashed border-brand/40 bg-white text-center text-sm font-medium text-brand hover:border-brand hover:bg-brand-soft">
                  <span>
                    <span className="block text-2xl leading-none">+</span>
                    Adicionar
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    className="sr-only"
                    onChange={(e) => {
                      addSelfies(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              )}
            </div>
          </Panel>

          <Panel
            n="2"
            title="Monte suas fotos"
            hint={`Toque numa ocasião para escolher (e de novo para desmarcar). Depois ajuste fundo, roupa e expressão${combinations ? `: são ${combinations} combinações` : ''}. Até ${max} fotos por pedido.`}
          >
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
              {catalog?.occasions.map((o) => {
                const count = totalOf(items.filter((it) => it.occasion === o.id))
                const blocked = !count && total >= max
                return (
                  <button
                    key={o.id}
                    onClick={() => toggle(o)}
                    disabled={blocked}
                    aria-pressed={count > 0}
                    title={blocked ? `Máximo de ${max} fotos por pedido` : count ? `Tirar ${o.name} do pedido` : `Adicionar foto ${o.name}`}
                    className={`group relative rounded-xl p-1.5 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      count ? 'bg-brand text-white' : 'bg-white ring-1 ring-line hover:ring-brand/50'
                    }`}
                  >
                    <OccasionPicture id={o.id} />
                    {count > 0 && (
                      <span className="absolute top-2.5 right-2.5 grid size-6 place-items-center rounded-full bg-white text-xs font-bold text-brand shadow">
                        {count > 1 ? count : '✓'}
                      </span>
                    )}
                    <span className="mt-1.5 block truncate px-1 text-sm font-semibold">{o.name}</span>
                    <span className={`block px-1 pb-0.5 text-xs ${count ? 'text-white/85' : 'text-brand'}`}>
                      {count ? (
                        <>
                          <span className="group-hover:hidden">Escolhido</span>
                          <span className="hidden group-hover:inline">Desmarcar</span>
                        </>
                      ) : (
                        '+ Adicionar'
                      )}
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="mt-5 flex items-baseline justify-between gap-3">
              <h3 className="font-semibold">Seu pedido</h3>
              <span className="text-sm text-muted">
                {total} de {max} fotos
              </span>
            </div>
            {items.length === 0 ? (
              <p className="mt-2 rounded-xl border-2 border-dashed border-line px-4 py-6 text-center text-sm text-muted">
                Nenhuma foto ainda. Toque numa ocasião acima para começar.
              </p>
            ) : (
              <ol className="mt-2 space-y-2.5">
                {items.map((it, i) => {
                  const o = occasionOf(it.occasion)
                  if (!o || !catalog) return null
                  return (
                    <li key={it.key} className="rounded-xl bg-[#f5f9fc] p-3 ring-1 ring-line">
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2.5">
                        <div className="flex min-w-0 flex-1 basis-56 items-start gap-3">
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
                          <div className="min-w-0">
                            <b className="block truncate leading-7">{o.name}</b>
                            <p className="text-xs text-muted">{o.description}</p>
                          </div>
                        </div>
                        <div className="ml-auto flex shrink-0 items-center gap-2">
                          <Stepper
                            qty={it.qty}
                            name={o.name}
                            canAdd={total < max}
                            onLess={() => changeQty(it.key, -1)}
                            onMore={() => changeQty(it.key, 1)}
                          />
                          <button
                            onClick={() => shuffle(it)}
                            title="Sortear fundo, roupa e expressão"
                            className="order-first flex min-h-9 items-center justify-center gap-2 rounded-full bg-brand px-3.5 text-sm font-semibold text-white shadow-[0_6px_14px_-8px_rgb(3_30_50/0.7)] transition hover:bg-brand-deep active:translate-y-px"
                          >
                            <svg
                              key={it.rolls ?? 0}
                              viewBox="0 0 20 20"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="1.7"
                              aria-hidden
                              className={`size-[18px] ${it.rolls ? 'roll' : ''}`}
                            >
                              <rect x="3.5" y="3.5" width="13" height="13" rx="3" />
                              <circle cx="7.3" cy="7.3" r="0.9" fill="currentColor" stroke="none" />
                              <circle cx="12.7" cy="7.3" r="0.9" fill="currentColor" stroke="none" />
                              <circle cx="10" cy="10" r="0.9" fill="currentColor" stroke="none" />
                              <circle cx="7.3" cy="12.7" r="0.9" fill="currentColor" stroke="none" />
                              <circle cx="12.7" cy="12.7" r="0.9" fill="currentColor" stroke="none" />
                            </svg>
                            Aleatório
                          </button>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-2 sm:grid-cols-3">
                        <Pick
                          label="Fundo"
                          value={it.background}
                          options={o.backgrounds}
                          names={catalog.backgrounds}
                          onChange={(v) => update(it.key, { background: v })}
                        />
                        <Pick
                          label="Roupa"
                          value={it.outfit}
                          options={o.outfits}
                          names={catalog.outfits}
                          onChange={(v) => update(it.key, { outfit: v })}
                        />
                        <Pick
                          label="Expressão"
                          value={it.expression}
                          options={o.expressions}
                          names={catalog.expressions}
                          onChange={(v) => update(it.key, { expression: v })}
                        />
                      </div>
                    </li>
                  )
                })}
              </ol>
            )}
          </Panel>
        </div>

        <div className="mt-5 flex flex-col gap-4 rounded-2xl bg-white p-5 ring-1 ring-line sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <label className="flex max-w-2xl items-start gap-3 text-sm text-muted">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-brand"
            />
            <span>
              Autorizo o uso das minhas selfies só para gerar estas fotos, incluindo o envio ao Google, que faz a geração. As selfies não ficam
              guardadas e as fotos são apagadas em 72 horas.{' '}
              <Link to="/privacidade" className="font-medium text-brand hover:underline">
                Política de privacidade
              </Link>
            </span>
          </label>
          <div className="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
            <button
              disabled={!canGenerate}
              onClick={generate}
              className="btn bg-brand text-white hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-brand/40"
            >
              {generating ? 'Revelando suas fotos…' : `Gerar ${total || ''} ${total === 1 ? 'foto' : 'fotos'}`}
            </button>
            <span className="text-xs text-muted">
              {notEnough
                ? `Você tem ${user.credits} ${user.credits === 1 ? 'crédito' : 'créditos'} para ${total} fotos.`
                : missing || `Usa ${total} ${total === 1 ? 'crédito' : 'créditos'}.`}
            </span>
          </div>
        </div>
        {message && (
          <p
            role="status"
            className={`mt-4 rounded-xl px-4 py-3 text-sm font-medium ${message.kind === 'ok' ? 'bg-[#e5f5ea] text-[#1d6b37]' : 'bg-brand-soft text-brand-deep'}`}
          >
            {message.text}
          </p>
        )}

        <section className="mt-14">
          <h2 className="display text-[clamp(28px,4vw,40px)]">Suas fotos</h2>
          {photos.length === 0 && !generating ? (
            <p className="mt-3 text-muted">Nenhuma foto ainda. Elas aparecem aqui assim que ficarem prontas.</p>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
              {busy.map((label, i) => (
                <figure key={`busy-${i}`}>
                  <div className="print">
                    <div className="aspect-[3/4] animate-pulse bg-gradient-to-b from-brand-soft to-brand/30" />
                  </div>
                  <figcaption className="mt-2 text-sm text-muted">Revelando {label}…</figcaption>
                </figure>
              ))}
              {photos.map((p) => (
                <PhotoCard key={p.id} photo={p} label={p.label ?? occasionOf(p.style)?.name ?? p.style} onDelete={() => removePhoto(p.id)} />
              ))}
            </div>
          )}
        </section>

        <p className="mt-16 text-center">
          <button onClick={deleteAccount} className="text-sm text-muted hover:text-brand-deep hover:underline">
            Excluir minha conta e todas as fotos
          </button>
        </p>
      </div>
    </div>
  )
}

function OccasionPicture({ id }: { id: string }) {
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

// − 1 + pill for how many photos of one combination. At one photo the − becomes a bin that removes the item.
function Stepper({ qty, name, canAdd, onLess, onMore }: { qty: number; name: string; canAdd: boolean; onLess: () => void; onMore: () => void }) {
  const icon = 'size-4'
  const button =
    'grid size-8 place-items-center rounded-full transition hover:bg-brand-soft hover:text-brand-deep disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent'
  return (
    <span className="flex w-[7.5rem] items-center justify-between rounded-full bg-white p-0.5 ring-1 ring-line">
      <button
        onClick={onLess}
        aria-label={qty === 1 ? `Remover ${name} do pedido` : `Uma foto a menos de ${name}`}
        title={qty === 1 ? 'Remover' : 'Uma a menos'}
        className={`${button} ${qty === 1 ? 'text-muted' : 'text-ink'}`}
      >
        {qty === 1 ? (
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className={icon}>
            <path d="M4 6h12M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6M8.7 9v4M11.3 9v4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ) : (
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className={icon}>
            <path d="M5 10h10" strokeLinecap="round" />
          </svg>
        )}
      </button>
      <span
        key={qty}
        className="rise w-6 text-center text-sm font-bold tabular-nums"
        aria-live="polite"
        aria-label={`${qty} ${qty === 1 ? 'foto' : 'fotos'}`}
      >
        {qty}
      </span>
      <button
        onClick={onMore}
        disabled={!canAdd}
        aria-label={`Mais uma foto de ${name}`}
        title={canAdd ? 'Mais uma com a mesma combinação' : 'Limite do pedido'}
        className={`${button} text-brand`}
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className={icon}>
          <path d="M10 5v10M5 10h10" strokeLinecap="round" />
        </svg>
      </button>
    </span>
  )
}

// A styled dropdown for one part of a photo (background, outfit or expression). Works with mouse and keyboard:
// arrows move, Enter or Space picks, Escape closes.
function Pick({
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

function Panel({ n, title, hint, children }: { n: string; title: string; hint: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6">
      <div className="flex items-baseline gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-bold text-brand-deep">{n}</span>
        <h2 className="text-xl font-semibold">{title}</h2>
      </div>
      <p className="mt-1 mb-5 pl-11 text-sm text-muted">{hint}</p>
      {children}
    </section>
  )
}

function PhotoCard({ photo, label, onDelete }: { photo: Photo; label: string; onDelete: () => void }) {
  const [src, setSrc] = useState<string>()
  const [hoursLeft] = useState(() => Math.max(0, Math.round((new Date(photo.expires_at).getTime() - Date.now()) / 3_600_000)))

  useEffect(() => {
    let url: string | undefined
    api
      .photoBlob(photo.id)
      .then((b) => {
        url = URL.createObjectURL(b)
        setSrc(url)
      })
      .catch(() => undefined)
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [photo.id])

  return (
    <figure>
      <div className="print">{src ? <img src={src} alt={label} className="develop" /> : <div className="aspect-[3/4] animate-pulse bg-brand-soft" />}</div>
      <figcaption className="mt-2 flex items-start justify-between gap-2">
        <span>
          <b className="block font-semibold">{label}</b>
          <span className="text-xs text-muted">apaga em {hoursLeft} h</span>
        </span>
        <span className="flex items-center gap-3 text-sm">
          {src && (
            <a href={src} download={`retratto-${photo.style}-${photo.id}.jpg`} className="font-semibold text-brand hover:underline">
              Baixar
            </a>
          )}
          <button onClick={onDelete} className="text-muted hover:text-brand-deep">
            Apagar
          </button>
        </span>
      </figcaption>
    </figure>
  )
}

// New e-mail accounts start with no credits: the six-digit code from the e-mail confirms it and adds the free photo.
function ConfirmEmail({ email, onDone }: { email: string; onDone: (user: User, free: boolean) => void }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setNote(null)
    try {
      const r = await api.verifyEmail(code)
      onDone(r.user, r.free_photo)
    } catch (err) {
      setNote({ kind: 'error', text: (err as Error).message })
    } finally {
      setBusy(false)
    }
  }

  async function resend() {
    setNote(null)
    try {
      const r = await api.resendCode()
      setCode('')
      setNote(
        r.code_sent
          ? { kind: 'ok', text: 'Enviamos um código novo.' }
          : { kind: 'error', text: 'Não conseguimos enviar agora. Tente de novo em alguns minutos.' },
      )
    } catch (err) {
      setNote({ kind: 'error', text: (err as Error).message })
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-4 rounded-3xl bg-white p-5 ring-1 ring-line sm:flex-row sm:items-center sm:p-6">
      <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-soft text-2xl" aria-hidden>
        ✉️
      </span>
      <div className="flex-1">
        <p className="font-semibold">Confirme seu e-mail e ganhe 1 foto grátis</p>
        <p className="mt-0.5 text-sm text-muted">
          Enviamos um código de 6 dígitos para <span className="font-medium text-ink">{email}</span>. Não chegou? Olhe o spam ou{' '}
          <button type="button" onClick={resend} className="font-semibold text-brand hover:underline">
            envie de novo
          </button>
          .
        </p>
        {note && <p className={`mt-2 text-sm font-medium ${note.kind === 'ok' ? 'text-[#1d6b37]' : 'text-brand-deep'}`}>{note.text}</p>}
      </div>
      <div className="flex gap-2">
        <input
          aria-label="Código de confirmação"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/D/g, ''))}
          placeholder="000000"
          className="field w-36 text-center text-lg font-semibold tracking-[0.3em]"
        />
        <button disabled={busy || code.length !== 6} className="btn bg-brand text-white hover:bg-brand-deep disabled:opacity-50">
          {busy ? '…' : 'Confirmar'}
        </button>
      </div>
    </form>
  )
}
