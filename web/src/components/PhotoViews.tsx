import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { Photo } from '../lib/api'
import { expiresLabel } from '../lib/format'
import { Bone } from './Skeletons'
import { usePhotoImage } from '../lib/queries'

// "Advocacia · Escritório · Terno" → occasion on top, the rest underneath.
function splitLabel(label: string) {
  const [first, ...rest] = label.split(' · ')
  return { title: first, detail: rest.join(' · ') }
}

// A photo that is still being made.
export function DevelopingPrint({ label }: { label?: string }) {
  const { title, detail } = splitLabel(label ?? '')
  return (
    <figure>
      <div className="print">
        <div className="developing grid place-items-center">
          <svg viewBox="0 0 60 80" className="emerge w-1/2 text-brand" fill="currentColor" aria-hidden>
            <circle cx="30" cy="28" r="13" />
            <path d="M6 80c0-15 10.7-25 24-25s24 10 24 25z" />
          </svg>
        </div>
      </div>
      {label && (
        <figcaption className="mt-3">
          <b className="block truncate font-semibold">{title}</b>
          <span className="block truncate text-sm text-muted">{detail ? `${detail} · revelando…` : 'Revelando…'}</span>
        </figcaption>
      )}
    </figure>
  )
}

const pill = 'inline-flex min-h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-semibold transition active:translate-y-px'

export function PhotoCard({ photo, label, onDelete }: { photo: Photo; label: string; onDelete: () => void }) {
  const { data: src } = usePhotoImage(photo.id)
  const [confirming, setConfirming] = useState(false)
  const { title, detail } = splitLabel(label)

  return (
    <figure>
      <div className="print">{src ? <img src={src} alt={label} className="develop" /> : <Bone className="aspect-[3/4] rounded-none" />}</div>
      <figcaption className="mt-3">
        <b className="block truncate font-semibold" title={label}>
          {title}
        </b>
        {detail && <span className="block truncate text-sm text-muted">{detail}</span>}
        <span className="mt-1 block text-xs text-muted">{expiresLabel(photo.expires_at)}</span>

        {confirming ? (
          <div className="rise mt-3">
            <p className="text-sm font-medium">Apagar esta foto? Não dá para desfazer.</p>
            <div className="mt-2 flex flex-wrap gap-2">
              <button onClick={onDelete} className={`${pill} bg-ink text-white hover:bg-black`}>
                Sim, apagar
              </button>
              <button onClick={() => setConfirming(false)} className={`${pill} bg-white text-muted ring-1 ring-line hover:text-ink`}>
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {src && (
              <a href={src} download={`retratto-${photo.style}-${photo.id}.jpg`} className={`${pill} bg-brand text-white hover:bg-brand-deep`}>
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-4">
                  <path d="M10 3.5v9M6 9l4 4 4-4M4 16.5h12" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Baixar
              </a>
            )}
            <button
              onClick={() => setConfirming(true)}
              aria-label={`Apagar a foto ${label}`}
              className={`${pill} bg-white text-muted ring-1 ring-line hover:text-brand-deep hover:ring-brand/40`}
            >
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="size-4">
                <path d="M4 6h12M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6M8.7 9v4M11.3 9v4" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Apagar
            </button>
          </div>
        )}
      </figcaption>
    </figure>
  )
}

// What the dialog shows: photos being made, the finished ones, or why it failed.
export type Reveal =
  | { phase: 'working'; labels: string[] }
  | { phase: 'done'; photos: Photo[]; failed: string[] }
  | { phase: 'error'; text: string }

const STEPS: [number, string][] = [
  [0, 'Lendo suas selfies'],
  [5, 'Ajustando luz, fundo e roupa'],
  [12, 'Revelando os detalhes do rosto'],
  [22, 'Quase lá'],
]

export function RevealDialog({
  reveal,
  labelOf,
  onDelete,
  onClose,
}: {
  reveal: Reveal
  labelOf: (p: Photo) => string
  onDelete: (id: number) => void
  onClose: () => void
}) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)
  const [seconds, setSeconds] = useState(0)
  const working = reveal.phase === 'working'
  const close = useRef(onClose)
  useEffect(() => {
    close.current = onClose
  })

  useEffect(() => {
    panel.current?.focus()
    const onKey = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && close.current()
    document.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [])

  useEffect(() => {
    if (!working) return
    const t = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [working])

  const step = [...STEPS].reverse().find(([at]) => seconds >= at)![1]
  // Generation takes 10 to 30 s; the bar eases towards the end and never claims to be done before it is.
  const progress = Math.min(94, 100 * (1 - Math.exp(-seconds / 12)))

  let body: ReactNode
  if (reveal.phase === 'working') {
    body = (
      <>
        <Heading id={titleId} title={reveal.labels.length === 1 ? 'Revelando sua foto' : `Revelando suas ${reveal.labels.length} fotos`}>
          Leva de 10 a 30 segundos. Pode fechar esta janela: as fotos aparecem em Minhas fotos quando ficarem prontas.
        </Heading>
        <div className="mt-5" aria-live="polite">
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span key={step} className="rise font-medium">
              {step}…
            </span>
            <span className="tabular-nums text-muted">{seconds} s</span>
          </div>
          <span className="mt-2 block h-2 overflow-hidden rounded-full bg-line">
            <span className="block h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear" style={{ width: `${progress}%` }} />
          </span>
        </div>
        <Grid count={reveal.labels.length}>
          {reveal.labels.map((l, i) => (
            <DevelopingPrint key={i} label={l} />
          ))}
        </Grid>
      </>
    )
  } else if (reveal.phase === 'done' && reveal.photos.length) {
    body = (
      <>
        <Heading id={titleId} title={reveal.photos.length === 1 ? 'Sua foto foi revelada' : 'Suas fotos foram reveladas'}>
          Baixe agora ou depois, em Minhas fotos. Cada foto fica disponível por 48 horas.
        </Heading>
        {reveal.failed.length > 0 && (
          <p className="mt-4 rounded-xl bg-brand-soft px-4 py-3 text-sm text-brand-deep">
            Não deu para revelar {reveal.failed.join(', ')}. {reveal.failed.length === 1 ? 'O crédito voltou' : 'Os créditos voltaram'} para você.
          </p>
        )}
        <Grid count={reveal.photos.length}>
          {reveal.photos.map((p) => (
            <PhotoCard key={p.id} photo={p} label={labelOf(p)} onDelete={() => onDelete(p.id)} />
          ))}
        </Grid>
      </>
    )
  } else {
    // An error already says what happened (and whether the credits came back); only "every photo failed" adds the advice.
    const text =
      reveal.phase === 'error'
        ? reveal.text
        : `Não deu para revelar ${reveal.failed.join(', ')}. Os créditos voltaram para você. Tente de novo com outra selfie, de frente e com boa luz.`
    body = (
      <Heading id={titleId} title="Não deu para revelar desta vez">
        {text}
      </Heading>
    )
  }

  return (
    // The panel always fits the window: heading and buttons stay put, and only the photos scroll when there are many.
    <div className="backdrop-in fixed inset-0 z-50 grid place-items-center bg-ink/60 p-4" onClick={onClose}>
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="rise relative flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col rounded-3xl bg-white p-6 shadow-[0_30px_80px_-30px_rgb(3_30_50/0.6)] outline-none sm:p-8 short:sm:p-6"
      >
        <button
          onClick={onClose}
          aria-label="Fechar"
          className="absolute top-4 right-4 grid size-10 place-items-center rounded-full text-muted transition hover:bg-brand-soft hover:text-ink"
        >
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-5">
            <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
          </svg>
        </button>
        {body}
        {!working && (
          <div className="mt-8 flex shrink-0 flex-wrap justify-end gap-3 short:mt-5 tiny:mt-3">
            {reveal.phase === 'done' && reveal.photos.length > 0 && (
              <Link to="/fotos" className="btn bg-white text-ink ring-1 ring-line hover:ring-ink/30">
                Ver minhas fotos
              </Link>
            )}
            <button onClick={onClose} className="btn bg-ink text-white hover:bg-black">
              {reveal.phase === 'done' && reveal.photos.length ? 'Montar mais fotos' : 'Fechar'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

function Heading({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <div className="pr-10">
      <h2 id={id} className="display text-[clamp(28px,4vw,40px)]">
        {title}
      </h2>
      <p className="mt-2 max-w-xl text-muted short:text-sm">{children}</p>
    </div>
  )
}

function Grid({ count, children }: { count: number; children: ReactNode }) {
  // One photo is sized by the window height too, so photo, caption and buttons fit without scrolling.
  return (
    <div className="-mx-1 mt-6 min-h-0 overflow-y-auto px-1 pb-1 short:mt-4 tiny:mt-3">
      <div className={`grid gap-5 ${count === 1 ? 'w-[clamp(6rem,calc((100dvh-30rem)*0.75),15rem)] sm:w-[clamp(6rem,calc((100dvh-27rem)*0.75),15rem)]' : 'grid-cols-2 sm:grid-cols-3'}`}>{children}</div>
    </div>
  )
}
