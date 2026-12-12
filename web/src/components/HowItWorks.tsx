import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { examplePhoto, exampleSelfie, STYLE_ORDER } from '../lib/examples'

// Short looping "videos" of the studio, drawn with the page's own markup instead of real video files: they stay
// sharp at any size, weigh nothing and always match the real app. Each clip is a list of frames; a frame says how
// long it lasts, which element the cursor points at (data-t) and whether it clicks there.
type Frame = { ms: number; at: string; click?: boolean }


export function HowItWorks() {
  return (
    <div className="mt-10 grid gap-10 md:grid-cols-3 md:gap-6 lg:gap-8">
      <Step n={1} title="Envie até 3 selfies">
        <Clip frames={UPLOAD}>{(f) => <UploadScene f={f} />}</Clip>
      </Step>
      <Step n={2} title="Monte o seu estilo">
        <Clip frames={PICK}>{(f) => <PickScene f={f} />}</Clip>
      </Step>
      <Step n={3} title="Baixe e use">
        <Clip frames={DOWNLOAD}>{(f) => <DownloadScene f={f} />}</Clip>
      </Step>
    </div>
  )
}

function Step({ n, title, children }: { n: number; title: string; children: ReactNode }) {
  return (
    <div>
      <span className="inline-block rounded-full bg-brand-soft px-3 py-1 text-xs font-bold tracking-wider text-brand-deep uppercase">Passo {n}</span>
      <h3 className="mt-3 text-xl font-semibold">{title}</h3>
      <div className="mt-5">{children}</div>
    </div>
  )
}

function Clip({ frames, children }: { frames: Frame[]; children: (frame: number) => ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [frame, setFrame] = useState(0)
  const [visible, setVisible] = useState(false)
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null)
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const shown = still ? frames.length - 1 : frame

  // Only play while on screen.
  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (still || !visible) return
    const t = setTimeout(() => setFrame((f) => (f + 1) % frames.length), frames[frame].ms)
    return () => clearTimeout(t)
  }, [frame, frames, visible, still])

  // Point the cursor at the centre of this frame's target element.
  useLayoutEffect(() => {
    const s = stage.current
    const t = s?.querySelector<HTMLElement>(`[data-t="${frames[shown].at}"]`)
    if (!s || !t) return
    const a = s.getBoundingClientRect()
    const b = t.getBoundingClientRect()
    setCursor({ x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2 })
  }, [shown, frames, visible])

  const clicking = frames[shown].click

  return (
    <div ref={box} aria-hidden="true" className="overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_-28px_rgb(3_30_50/0.55)] ring-1 ring-line">
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
        <span className="size-2 rounded-full bg-brand" />
        <span className="size-2 rounded-full bg-sun" />
        <span className="size-2 rounded-full bg-line" />
        <span className="ml-2 text-[11px] text-muted">retratto · meu estúdio</span>
      </div>
      <div ref={stage} className="relative aspect-[4/3] bg-[#f5f9fc] p-[5%]">
        {children(shown)}
        <span data-t="rest" className="absolute right-[14%] bottom-[12%] size-px" />
        {cursor && !still && (
          <span
            className="pointer-events-none absolute z-20 transition-[left,top] duration-[600ms] ease-in-out"
            style={{ left: cursor.x, top: cursor.y }}
          >
            {clicking && <span key={shown} className="tap absolute -top-4 -left-4 size-8 rounded-full bg-brand/40" />}
            <svg viewBox="0 0 22 24" className={`relative -mt-0.5 -ml-1 w-5 transition-transform drop-shadow ${clicking ? 'scale-90' : ''}`}>
              <path d="M4 2v17l4.5-4.5 3 6.5 2.6-1.1-3-6.4H17z" fill="#0f1b26" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </div>
    </div>
  )
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex h-full flex-col rounded-xl bg-white p-[5%] ring-1 ring-line">
      <p className="text-[13px] font-semibold">{title}</p>
      {children}
    </div>
  )
}

const UPLOAD: Frame[] = [
  { ms: 900, at: 'rest' },
  { ms: 800, at: 'add' },
  { ms: 450, at: 'add', click: true },
  { ms: 1300, at: 'status' },
  { ms: 1800, at: 'status' },
]

function UploadScene({ f }: { f: number }) {
  const has = f >= 3
  return (
    <Panel title="1 · Suas selfies">
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {has ? (
          <div className="relative">
            <div className="print develop p-1 pb-1.5">
              <img src={exampleSelfie('ana')} alt="" />
            </div>
            <span className="absolute inset-x-1 bottom-1.5 h-1 overflow-hidden rounded-full bg-white/70">
              <span className="fill block h-full bg-brand" />
            </span>
            {f >= 4 && <span className="develop absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-brand text-xs font-bold text-white">✓</span>}
          </div>
        ) : (
          <AddTile t="add" pressed={f === 2} />
        )}
        <AddTile />
        <AddTile />
      </div>
      <p data-t="status" className="mt-auto self-start text-[12px] text-muted">
        {f < 3 ? 'Nenhuma selfie ainda' : f === 3 ? 'Enviando…' : <b className="text-ink">1 selfie pronta</b>}
      </p>
    </Panel>
  )
}

function AddTile({ t, pressed }: { t?: string; pressed?: boolean }) {
  return (
    <span
      data-t={t}
      className={`grid aspect-[3/4] place-items-center rounded-lg border-2 border-dashed text-center text-[11px] font-medium text-brand transition ${
        pressed ? 'scale-95 border-brand bg-brand-soft' : 'border-brand/35 bg-white'
      }`}
    >
      <span>
        <span className="block text-lg leading-none">+</span>
        Adicionar
      </span>
    </span>
  )
}

// Adds a LinkedIn photo, switches its background to Escritório and its outfit to Terno, then presses "Gerar".
const PICK: Frame[] = [
  { ms: 800, at: 'rest' },
  { ms: 700, at: 's0' },
  { ms: 500, at: 's0', click: true },
  { ms: 700, at: 'bg' },
  { ms: 600, at: 'bg', click: true },
  { ms: 700, at: 'of' },
  { ms: 600, at: 'of', click: true },
  { ms: 700, at: 'go' },
  { ms: 500, at: 'go', click: true },
  { ms: 1300, at: 'go' },
]

function PickScene({ f }: { f: number }) {
  const added = f >= 2
  const background = f >= 4 ? 'Escritório' : 'Cinza'
  const outfit = f >= 6 ? 'Terno' : 'Blazer'
  return (
    <Panel title="2 · Monte suas fotos">
      <div className="mt-2 grid w-[84%] grid-cols-6 gap-1">
        {[...STYLE_ORDER, 'saude'].map((s, i) => (
          <span key={s} data-t={`s${i}`} className={`rounded-md p-0.5 transition duration-300 ${i === 0 && added ? 'bg-brand' : 'bg-white ring-1 ring-line'}`}>
            <img src={examplePhoto('ana', s)} alt="" className="aspect-[3/4] w-full rounded object-cover" />
          </span>
        ))}
      </div>
      {added ? (
        <div className="develop mt-2 rounded-lg bg-[#f5f9fc] p-1.5 ring-1 ring-line">
          <p className="flex items-center gap-1.5 text-[11px] font-semibold">
            <span className="grid size-4 place-items-center rounded-full bg-brand text-[9px] text-white">1</span>
            LinkedIn
          </p>
          <div className="mt-1 grid grid-cols-2 gap-1.5">
            <Choice t="bg" label="Fundo" value={background} pressed={f === 4} />
            <Choice t="of" label="Roupa" value={outfit} pressed={f === 6} />
          </div>
        </div>
      ) : (
        <p className="mt-2 rounded-lg border border-dashed border-line py-3 text-center text-[11px] text-muted">Toque numa ocasião</p>
      )}
      <div className="mt-auto flex items-center justify-between gap-2 pt-2">
        <span className="truncate text-[11px] text-muted">{added ? `LinkedIn · ${background} · ${outfit}` : 'Nenhuma foto'}</span>
        <span
          data-t="go"
          className={`shrink-0 rounded-full px-3 py-1.5 text-[12px] font-semibold text-white transition ${added ? 'bg-brand' : 'bg-brand/40'} ${f === 8 ? 'scale-95' : ''}`}
        >
          {f >= 9 ? 'Revelando…' : added ? 'Gerar 1 foto' : 'Gerar fotos'}
        </span>
      </div>
    </Panel>
  )
}

function Choice({ t, label, value, pressed }: { t: string; label: string; value: string; pressed: boolean }) {
  return (
    <span data-t={t} className={`block rounded-md bg-white px-1.5 py-1 ring-1 transition ${pressed ? 'ring-brand' : 'ring-line'}`}>
      <span className="block text-[9px] text-muted">{label}</span>
      <span key={value} className="develop flex items-center justify-between text-[11px] font-semibold">
        {value} <span className="text-muted">▾</span>
      </span>
    </span>
  )
}

const RESULTS = ['linkedin', 'formatura', '3x4'] as const
const DOWNLOAD: Frame[] = [
  { ms: 700, at: 'rest' },
  { ms: 650, at: 'rest' },
  { ms: 650, at: 'rest' },
  { ms: 650, at: 'rest' },
  { ms: 800, at: 'get' },
  { ms: 400, at: 'get', click: true },
  { ms: 1700, at: 'get' },
]

function DownloadScene({ f }: { f: number }) {
  return (
    <Panel title="Suas fotos">
      <div className="mt-3 grid grid-cols-3 gap-2.5">
        {RESULTS.map((s, i) => {
          const ready = f >= i + 1
          return (
            <div key={s}>
              <div className="print p-1 pb-1.5">
                {ready ? (
                  <img src={examplePhoto('ana', s)} alt="" className="develop" />
                ) : (
                  <div className="aspect-[3/4] animate-pulse bg-gradient-to-b from-brand-soft to-brand/30" />
                )}
              </div>
              <div className="mt-1.5 flex h-5 justify-center">
                {ready && (
                  <span
                    data-t={i === 0 ? 'get' : undefined}
                    className={`rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-semibold text-white transition ${i === 0 && f === 5 ? 'scale-90 bg-brand-deep' : ''}`}
                  >
                    Baixar
                  </span>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <span
        className={`mt-auto self-center rounded-full bg-ink px-3 py-1.5 text-[11px] font-medium text-white transition duration-300 ${f >= 6 ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0'}`}
      >
        ✓ Foto salva no celular
      </span>
    </Panel>
  )
}
