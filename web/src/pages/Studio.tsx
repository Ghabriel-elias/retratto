import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { ConfirmEmailScreen } from '../components/ConfirmEmail'
import { RevealDialog, type Reveal } from '../components/PhotoViews'
import { OccasionGridSkeleton, StudioSkeleton } from '../components/Skeletons'
import { Spinner } from '../components/Spinner'
import { api, type Choice, type Occasion, type Photo } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useAddPhotos, useDeletePhoto, useStyles } from '../lib/queries'
import { DiceIcon, OccasionPicture, Pick } from '../components/StylePicker'
import { forgetWantedOccasion, wantedOccasion } from '../lib/wanted'

const WELCOME_MS = 12000

const MAX_SELFIES = 3

// One combination in the order and how many photos of it to make (each one comes out a little different).
type Item = Choice & { key: number; qty: number; rolls?: number }
const totalOf = (list: Item[]) => list.reduce((n, it) => n + it.qty, 0)

// The order survives a trip to "Comprar créditos" and back: the items are kept on this device (per account),
// the selfies and the consent only in memory, so they are gone when the tab closes.
const orderKey = (userId: number) => `retratto.pedido.${userId}`
let draft: { userId: number; selfies: File[]; consent: boolean } | null = null

function savedItems(userId: number): Item[] {
  try {
    const list = JSON.parse(localStorage.getItem(orderKey(userId)) ?? '[]')
    return Array.isArray(list) ? list : []
  } catch {
    return []
  }
}

export function Studio() {
  const { user, loading, setUser } = useAuth()
  const { data: catalog } = useStyles(Boolean(user))
  const addPhotos = useAddPhotos()
  const deletePhoto = useDeletePhoto()
  const [selfies, setSelfies] = useState<File[]>([])
  const [tooMany, setTooMany] = useState<{ picked: number; room: number } | null>(null)
  const [items, setItems] = useState<Item[]>([])
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState<string[]>([])
  const [reveal, setReveal] = useState<Reveal | null>(null)
  const [revealOpen, setRevealOpen] = useState(false)
  const [welcome, setWelcome] = useState<{ free: boolean } | null>(null)

  // Brings the saved order back as soon as the account is known (during render, so the empty order never shows).
  const [restoredFor, setRestoredFor] = useState<number | null>(null)
  if (user && restoredFor !== user.id) {
    setRestoredFor(user.id)
    setItems(savedItems(user.id))
    setSelfies(draft?.userId === user.id ? draft.selfies : [])
    setConsent(draft?.userId === user.id ? draft.consent : false)
  }
  useEffect(() => {
    if (!user || restoredFor !== user.id) return
    if (items.length) localStorage.setItem(orderKey(user.id), JSON.stringify(items))
    else localStorage.removeItem(orderKey(user.id))
    draft = { userId: user.id, selfies, consent }
  }, [user, restoredFor, items, selfies, consent])

  // Coming from an occasion page ("Foto de formatura"), the order starts with that occasion, once the saved order
  // and the catalog are in; it is not added twice and never past the order limit.
  const [wanted, setWanted] = useState(wantedOccasion)
  if (wanted && user && restoredFor === user.id && catalog) {
    setWanted(null)
    const o = catalog.occasions.find((x) => x.id === wanted)
    if (o) {
      setItems((cur) =>
        cur.some((it) => it.occasion === o.id) || totalOf(cur) >= catalog.max_per_order
          ? cur
          : [...cur, { key: Date.now() + Math.random(), qty: 1, occasion: o.id, background: o.backgrounds[0], outfit: o.outfits[0], expression: o.expressions[0] }],
      )
    }
  }
  useEffect(() => {
    if (wanted === null) forgetWantedOccasion()
  }, [wanted])

  const previews = useMemo(() => selfies.map((f) => URL.createObjectURL(f)), [selfies])
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews])
  // The notice after confirming the e-mail goes away by itself; the bar at its bottom shows the time left.
  useEffect(() => {
    if (!welcome) return
    const t = setTimeout(() => setWelcome(null), WELCOME_MS)
    return () => clearTimeout(t)
  }, [welcome])
  // Closing while the photos are being made only hides the dialog; the pill at the bottom brings it back.
  const closeReveal = useCallback(() => {
    setRevealOpen(false)
    setReveal((cur) => (cur?.phase === 'working' ? cur : null))
  }, [])

  if (loading) return <StudioSkeleton />
  if (!user) return <Navigate to="/entrar" replace />

  const max = catalog?.max_per_order ?? 10
  const occasionOf = (id: string) => catalog?.occasions.find((o) => o.id === id)
  const labelOf = (c: Choice) =>
    [occasionOf(c.occasion)?.name ?? c.occasion, catalog?.backgrounds[c.background]?.name, catalog?.outfits[c.outfit]?.name]
      .filter(Boolean)
      .join(' · ')

  // E-mail accounts confirm the address first; the free photo comes with it.
  if (!user.email_verified) {
    return (
      <ConfirmEmailScreen
        user={user}
        onDone={(u, free) => {
          setUser(u)
          setWelcome({ free })
        }}
      />
    )
  }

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
    // The phone's gallery can't be told how many to allow, so extra picks are dropped here, with a note saying so.
    const room = MAX_SELFIES - selfies.length
    setTooMany(picked.length > room ? { picked: picked.length, room } : null)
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
    const labels = items.flatMap((it) => Array<string>(it.qty).fill(labelOf(it)))
    setBusy(labels)
    setReveal({ phase: 'working', labels })
    setRevealOpen(true)
    // The order is on its way: drop the saved copy now, so leaving the page during the wait and coming back
    // doesn't bring it back ready to be paid again. If it fails, it is saved again below.
    const key = orderKey(user!.id)
    const sent = items
    localStorage.removeItem(key)
    try {
      const r = await api.generate(
        selfies,
        items.flatMap(({ occasion, background, outfit, expression, qty }) => Array<Choice>(qty).fill({ occasion, background, outfit, expression })),
      )
      setUser(r.user)
      addPhotos(r.photos)
      setItems([])
      setReveal({ phase: 'done', photos: r.photos, failed: r.failed })
    } catch (e) {
      localStorage.setItem(key, JSON.stringify(sent))
      setReveal({ phase: 'error', text: (e as Error).message })
      setRevealOpen(true)
    } finally {
      setBusy([])
    }
  }

  async function removePhoto(id: number) {
    await deletePhoto.mutateAsync(id).catch(() => undefined)
    setReveal((cur) => (cur?.phase === 'done' ? { ...cur, photos: cur.photos.filter((p) => p.id !== id) } : cur))
  }


  const photoLabel = (p: Photo) => p.label ?? occasionOf(p.style)?.name ?? p.style

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-10 sm:py-14">
        <div>
          <h1 className="display text-[clamp(36px,5vw,52px)]">Olá, {user.name.split(' ')[0]}</h1>
          <p className="mt-1 text-muted">Monte o pedido abaixo. Cada item vira uma foto.</p>
        </div>

        {welcome && (
          <div
            role="status"
            className={`develop relative mt-6 flex flex-col gap-4 overflow-hidden rounded-2xl p-5 ring-1 sm:flex-row sm:items-center sm:p-6 ${
              welcome.free ? 'bg-[#e5f5ea] text-[#1d6b37] ring-[#b7e3c4]' : 'bg-[#fff7e6] text-[#7a4a00] ring-[#f5d58a]'
            }`}
          >
            <span className={`grid size-12 shrink-0 place-items-center rounded-full ${welcome.free ? 'bg-[#1d6b37] text-white' : 'bg-[#f5a623] text-white'}`} aria-hidden>
              {welcome.free ? (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="size-6">
                  <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              ) : (
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" className="size-6">
                  <path d="M12 7.5v5.5M12 16.5v.5" strokeLinecap="round" />
                </svg>
              )}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-lg font-bold text-ink">{welcome.free ? 'E-mail confirmado! Sua foto grátis já está na conta.' : 'E-mail confirmado, mas sem foto grátis.'}</p>
              <p className="mt-0.5 font-medium">
                {welcome.free
                  ? 'Escolha o estilo que quiser e gere.'
                  : 'A foto grátis já foi usada neste aparelho ou nesta rede. Para gerar, compre créditos a partir de R$\u00a01,50 por foto.'}
              </p>
            </div>
            {!welcome.free && (
              <Link to="/creditos" className="btn shrink-0 bg-brand text-white hover:bg-brand-deep">
                Comprar créditos
              </Link>
            )}
            <span
              aria-hidden
              style={{ animationDuration: `${WELCOME_MS}ms` }}
              className={`absolute bottom-0 left-0 h-1 w-full origin-left animate-[shrink_linear_forwards] ${welcome.free ? 'bg-[#1d6b37]/40' : 'bg-[#f5a623]/60'}`}
            />
            <button
              type="button"
              onClick={() => setWelcome(null)}
              aria-label="Fechar aviso"
              className="absolute top-3 right-3 grid size-8 place-items-center rounded-full text-current opacity-60 hover:bg-black/5 hover:opacity-100 sm:static sm:self-start"
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" className="size-4" aria-hidden>
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              </svg>
            </button>
          </div>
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
                    onClick={() => {
                      setSelfies((cur) => cur.filter((_, j) => j !== i))
                      setTooMany(null)
                    }}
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
                    multiple={MAX_SELFIES - selfies.length > 1}
                    className="sr-only"
                    onChange={(e) => {
                      addSelfies(e.target.files)
                      e.target.value = ''
                    }}
                  />
                </label>
              )}
            </div>
            {tooMany && (
              <p role="status" className="mt-3 rounded-xl bg-[#fff7e6] px-3 py-2 text-sm font-medium text-[#7a4a00]">
                O limite é de {MAX_SELFIES} selfies. Você escolheu {tooMany.picked}
                {tooMany.room < MAX_SELFIES ? ` e só cabia${tooMany.room === 1 ? '' : 'm'} mais ${tooMany.room}` : ''}, então ficamos com{' '}
                {tooMany.room === 1 ? 'a primeira' : 'as primeiras'}. Toque no ✕ para trocar.
              </p>
            )}
          </Panel>

          <Panel
            n="2"
            title="Monte suas fotos"
            hint="Toque numa ocasião para escolher (e de novo para desmarcar). Depois ajuste fundo, roupa e expressão. Escolha quantas fotos quiser: cada uma usa 1 crédito."
          >
            {!catalog && <OccasionGridSkeleton />}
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
                    title={blocked ? `Máximo de ${max} fotos de uma vez` : count ? `Tirar ${o.name} do pedido` : `Adicionar foto ${o.name}`}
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

            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <h3 className="font-semibold">
                Seu pedido
                {total > 0 && (
                  <span className="font-normal text-muted">
                    {' '}
                    · {total} {total === 1 ? 'foto' : 'fotos'} = {total} {total === 1 ? 'crédito' : 'créditos'}
                  </span>
                )}
              </h3>
              <span
                className={`rounded-full px-3 py-1 text-sm font-semibold ${
                  notEnough ? 'bg-[#fef2f2] text-[#991b1b]' : 'bg-[#e5f5ea] text-[#1d6b37]'
                }`}
              >
                Saldo: {user.credits} {user.credits === 1 ? 'crédito' : 'créditos'}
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
                            <DiceIcon rolls={it.rolls} />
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
              guardadas e as fotos são apagadas em 48 horas.{' '}
              <Link to="/privacidade" className="font-bold text-brand hover:underline">
                Política de privacidade
              </Link>
            </span>
          </label>
          <div className="flex shrink-0 flex-col items-stretch gap-1 sm:items-end">
            {notEnough && !generating ? (
              // Without enough credits the main action becomes buying them, instead of a dead grey button.
              <>
                <Link to="/creditos" className="btn bg-brand text-white hover:bg-brand-deep">
                  Comprar créditos
                </Link>
                <span className="text-xs text-muted sm:text-right">
                  {user.credits
                    ? `Você tem ${user.credits} ${user.credits === 1 ? 'crédito' : 'créditos'} para ${total} fotos. Tire ${total - user.credits} do pedido ou compre mais.`
                    : 'Você está sem créditos. Pacotes a partir de R$\u00a01,50 por foto.'}
                </span>
              </>
            ) : (
              <>
                <button
                  disabled={!canGenerate}
                  onClick={generate}
                  className="btn bg-brand text-white hover:bg-brand-deep disabled:cursor-not-allowed disabled:bg-brand/40"
                >
                  {generating ? (
                    <>
                      <Spinner label="Revelando suas fotos" /> Revelando suas fotos
                    </>
                  ) : (
                    `Gerar ${total || ''} ${total === 1 ? 'foto' : 'fotos'}`
                  )}
                </button>
                <span className="text-xs text-muted sm:text-right">{missing || `Usa ${total} ${total === 1 ? 'crédito' : 'créditos'}.`}</span>
              </>
            )}
          </div>
        </div>

      </div>
      {reveal && revealOpen && <RevealDialog reveal={reveal} labelOf={photoLabel} onDelete={removePhoto} onClose={closeReveal} />}
      {reveal && !revealOpen && (
        <button
          onClick={() => setRevealOpen(true)}
          className="rise fixed bottom-5 left-1/2 z-40 flex -translate-x-1/2 items-center gap-3 rounded-full bg-ink py-2.5 pr-2.5 pl-5 text-sm font-medium text-white shadow-[0_14px_34px_-12px_rgb(3_30_50/0.7)]"
        >
          {reveal.phase === 'working' ? 'Revelando suas fotos…' : 'Suas fotos foram reveladas'}
          <span className="rounded-full bg-white px-3 py-1 text-ink">Ver</span>
        </button>
      )}
    </div>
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
        title={canAdd ? 'Mais uma com a mesma combinação' : 'Máximo de fotos de uma vez'}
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
