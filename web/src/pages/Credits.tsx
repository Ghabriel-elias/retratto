import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { ConfirmEmailScreen } from '../components/ConfirmEmail'
import { Bone } from '../components/Skeletons'
import { Spinner } from '../components/Spinner'
import { api, type Package, type Payment, type User } from '../lib/api'
import { useAuth } from '../lib/auth'
import { brl, creditsLabel } from '../lib/format'
import { examplePhoto } from '../lib/examples'
import { CONTACT_EMAIL } from '../lib/legal'
import { usePlans } from '../lib/queries'

export function Credits() {
  const { user, loading, setUser } = useAuth()
  const plans = usePlans()
  const [params, setParams] = useSearchParams()
  const paymentId = Number(params.get('pagamento')) || null

  if (!loading && !user) return <Navigate to="/entrar" replace />
  if (user && !user.email_verified) return <ConfirmEmailScreen user={user} onDone={(u) => setUser(u)} />

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-8 sm:py-10 short:py-6 max-sm:short:py-4">
        <div className="mx-auto max-w-5xl">
          <div className="flex items-center justify-between gap-3 sm:items-end sm:gap-4">
            <div>
              <h1 className="display text-[clamp(34px,4.5vw,48px)] short:text-[clamp(30px,4vw,40px)] max-sm:text-[28px]">Comprar créditos</h1>
              <p className="mt-1 text-muted max-sm:hidden">Cada crédito vira uma foto pronta, no estilo que você escolher.</p>
            </div>
            <div className="flex shrink-0 items-center gap-2 rounded-full bg-white py-1.5 pr-3.5 pl-1.5 ring-1 ring-line sm:gap-3 sm:py-2 sm:pr-4 sm:pl-2">
              <span className="grid size-8 place-items-center rounded-full bg-brand-soft text-brand-deep">
                <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="size-4">
                  <rect x="2.5" y="5" width="15" height="11" rx="2" />
                  <circle cx="10" cy="10.5" r="2.8" />
                  <path d="M7 5l1.2-2h3.6L13 5" strokeLinejoin="round" />
                </svg>
              </span>
              <span className="text-sm text-muted max-sm:sr-only">Seu saldo</span>
              {user ? <span className="font-semibold text-brand-deep">{creditsLabel(user.credits)}</span> : <Bone className="h-5 w-20" />}
            </div>
          </div>

          {paymentId ? (
            <PixPanel id={paymentId} onReset={() => setParams({}, { replace: true })} />
          ) : plans.isPending || !user ? (
            <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
              <div className="grid gap-4 sm:grid-cols-2">
                <Bone className="h-80 rounded-3xl" />
                <Bone className="h-80 rounded-3xl" />
              </div>
              <Bone className="h-80 rounded-3xl" />
            </div>
          ) : !plans.data?.available ? (
            <Soon />
          ) : (
            <Shop user={user} packages={plans.data.packages} onPayment={(p) => setParams({ pagamento: String(p.id) })} />
          )}
        </div>
      </div>
    </div>
  )
}

const FAN: Record<number, string[]> = {
  0: ['linkedin', 'formatura', 'casual'],
  1: ['estudio', 'linkedin', 'saude', 'tecnologia'],
}

const INCLUDED = [
  'Qualquer uma das 15 ocasiões, com fundo, roupa e expressão à sua escolha',
  'Foto em alta resolução, pronta para baixar',
  'Créditos não vencem',
  'Reembolso dos créditos não usados em até 7 dias',
]

function Shop({ user, packages, onPayment }: { user: User; packages: Package[]; onPayment: (p: Payment) => void }) {
  const qc = useQueryClient()
  const [chosen, setChosen] = useState(packages[packages.length - 1]?.id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pkg = packages.find((p) => p.id === chosen)
  const base = Math.max(...packages.map((p) => p.price / p.credits))
  const best = packages.reduce((a, b) => (b.price / b.credits < a.price / a.credits ? b : a), packages[0])

  async function buy() {
    if (!pkg) return
    setBusy(true)
    setError('')
    try {
      const { payment } = await api.buy(pkg.id)
      qc.setQueryData(['payment', payment.id], { payment, user })
      onPayment(payment)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px] short:mt-5">
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-muted uppercase">Escolha o pacote</h2>
        <div role="radiogroup" aria-label="Pacotes" className="mt-3 grid grid-cols-2 gap-3 sm:gap-4">
          {packages.map((p, i) => {
            const each = p.price / p.credits
            const saving = Math.round((1 - each / base) * 100)
            const on = p.id === chosen
            const fan = FAN[i] ?? FAN[0]
            return (
              <button
                key={p.id}
                role="radio"
                aria-checked={on}
                onClick={() => setChosen(p.id)}
                className={`group relative flex flex-col overflow-hidden rounded-3xl bg-white text-left transition ${
                  on ? 'shadow-[0_18px_40px_-24px_rgb(3_105_161/0.6)] ring-2 ring-brand' : 'ring-1 ring-line hover:ring-ink/25'
                }`}
              >
                <span className={`relative flex h-32 items-end justify-center overflow-hidden transition short:h-24 max-sm:h-16 max-sm:short:h-11 ${on ? 'bg-brand-soft' : 'bg-[#eef4f9]'}`}>
                  {fan.map((style, j) => {
                    const mid = (fan.length - 1) / 2
                    return (
                      <span
                        key={style}
                        className="print absolute bottom-[-18px] w-[72px] short:w-[60px] max-sm:short:hidden"
                        style={{
                          transform: `translateX(${(j - mid) * 46}px) rotate(${(j - mid) * 7}deg)`,
                          zIndex: 10 - Math.abs(Math.round((j - mid) * 2)),
                        }}
                      >
                        <img src={examplePhoto(j % 2 ? 'joao' : 'ana', style)} alt="" loading="lazy" />
                      </span>
                    )
                  })}
                  {p.id === best.id && packages.length > 1 && (
                    <span className="absolute top-3 left-3 z-20 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold tracking-wide text-white uppercase">
                      Melhor custo
                    </span>
                  )}
                  <span
                    aria-hidden
                    className={`absolute top-3 right-3 z-20 grid size-6 place-items-center rounded-full ring-2 transition ${on ? 'bg-brand ring-brand' : 'bg-white ring-line'}`}
                  >
                    {on && (
                      <svg viewBox="0 0 16 16" fill="none" stroke="white" strokeWidth="2.4" className="size-3.5">
                        <path d="M3.5 8.5l3 3 6-6.5" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    )}
                  </span>
                </span>
                <span className="flex flex-1 flex-col p-5 max-sm:p-3.5 short:p-4">
                  <span className="flex items-baseline gap-2">
                    <span className="display text-5xl leading-none max-sm:text-4xl short:text-4xl">{p.credits}</span>
                    <span className="text-lg font-semibold">fotos</span>
                  </span>
                  <span className="mt-4 flex flex-wrap items-end justify-between gap-2 short:mt-2">
                    <span>
                      <span className="block text-2xl font-bold max-sm:text-xl short:text-xl">{brl(p.price)}</span>
                      <span className="text-sm text-muted">{brl(each)} por foto</span>
                    </span>
                    {saving > 0 && (
                      <span className="rounded-full bg-[#fef3c7] px-2.5 py-1 text-xs font-semibold text-[#92400e]">Economize {saving}%</span>
                    )}
                  </span>
                </span>
              </button>
            )
          })}
        </div>

        <Included className="mt-4 hidden short:mt-3 lg:block" />
      </div>

      <aside className="rounded-3xl bg-white p-5 ring-1 ring-line sm:p-6 short:sm:p-5 lg:sticky lg:top-24">
        <h2 className="font-semibold max-sm:sr-only">Resumo</h2>
        <dl className="mt-4 space-y-2.5 text-[15px] max-sm:mt-0 short:mt-3 short:space-y-2">
          <div className="flex justify-between gap-3 max-sm:hidden">
            <dt className="text-muted">Pacote</dt>
            <dd className="font-medium">{pkg ? `${pkg.credits} fotos` : '—'}</dd>
          </div>
          <div className="flex justify-between gap-3 max-sm:hidden">
            <dt className="text-muted">Preço por foto</dt>
            <dd className="font-medium">{pkg ? brl(pkg.price / pkg.credits) : '—'}</dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-muted">Saldo depois da compra</dt>
            <dd className="font-medium">{pkg ? creditsLabel(user.credits + pkg.credits) : '—'}</dd>
          </div>
        </dl>
        <div className="mt-4 flex items-end justify-between border-t border-dashed border-line pt-4">
          <span className="font-semibold">Total</span>
          <span className="display text-4xl leading-none">{pkg ? brl(pkg.price) : '—'}</span>
        </div>

        {user.email_verified ? (
          <button disabled={busy || !pkg} onClick={buy} className="btn mt-5 w-full bg-brand text-white hover:bg-brand-deep disabled:opacity-60">
            {busy ? <Spinner /> : <PixIcon />}
            {busy ? 'Gerando o Pix…' : 'Pagar com Pix'}
          </button>
        ) : (
          <p className="mt-5 rounded-2xl bg-[#f5f9fc] p-4 text-sm text-muted ring-1 ring-line">
            Confirme seu e-mail antes de comprar.{' '}
            <Link to="/estudio" className="font-semibold text-brand hover:underline">
              Confirmar agora
            </Link>
          </p>
        )}
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-[#fef2f2] px-3 py-2.5 text-sm font-medium text-[#991b1b]">
            {error}
          </p>
        )}

        <ul className="mt-5 space-y-2 border-t border-line pt-4 text-sm text-muted max-sm:hidden short:mt-4 short:pt-3">
          <li className="flex items-center gap-2">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="size-4 shrink-0">
              <rect x="4" y="9" width="12" height="8" rx="1.8" />
              <path d="M7 9V6.5a3 3 0 016 0V9" />
            </svg>
            Pagamento processado pelo Mercado Pago
          </li>
          <li className="flex items-center gap-2">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden className="size-4 shrink-0">
              <path d="M11 2.5L4.5 11H10l-1 6.5L15.5 9H10l1-6.5z" strokeLinejoin="round" />
            </svg>
            Créditos liberados assim que o Pix cai
          </li>
        </ul>
      </aside>
      <Included className="lg:hidden" />
    </div>
  )
}

// What every package includes. On phones it comes after the summary, so choosing and paying fit on one screen.
function Included({ className = '' }: { className?: string }) {
  return (
    <div className={`rounded-3xl bg-white p-5 ring-1 ring-line short:p-4 ${className}`}>
      <h2 className="font-semibold">Em todos os pacotes</h2>
      <ul className="mt-3 grid gap-x-6 gap-y-2 text-[15px] sm:grid-cols-2 short:mt-2 short:text-sm">
        {INCLUDED.map((t) => (
          <li key={t} className="flex gap-2.5">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden className="mt-0.5 size-5 shrink-0 text-brand">
              <path d="M5 10.5l3.2 3.2L15 6.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <span className="text-ink/85">{t}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function PixPanel({ id, onReset }: { id: number; onReset: () => void }) {
  const { setUser } = useAuth()
  const [copied, setCopied] = useState(false)
  const query = useQuery({
    queryKey: ['payment', id],
    queryFn: async () => {
      const r = await api.payment(id)
      // The balance in the header changes as soon as the payment is confirmed.
      setUser(r.user)
      return r
    },
    refetchInterval: (q) => (q.state.data?.payment.status === 'pending' ? 4000 : false),
    refetchOnWindowFocus: true,
  })
  const payment = query.data?.payment
  const left = useCountdown(payment?.status === 'pending' ? payment.expires_at : null)

  if (query.isError) {
    return (
      <Card>
        <p className="font-semibold">Não encontramos esse pagamento.</p>
        <button onClick={onReset} className="btn mt-5 bg-ink text-white hover:bg-black">
          Escolher um pacote
        </button>
      </Card>
    )
  }

  if (!payment) return <Bone className="mx-auto mt-8 h-96 max-w-3xl rounded-3xl" />

  if (payment.status === 'approved') {
    return (
      <Card>
        <span className="pop grid size-14 place-items-center rounded-full bg-brand text-white">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden className="size-7">
            <path d="M5 12.5l4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="display mt-5 text-3xl">Pagamento confirmado</p>
        <p className="mt-1 text-muted">
          {payment.credits} créditos entraram na sua conta. Bora fazer as fotos?
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/estudio" className="btn bg-brand text-white hover:bg-brand-deep">
            Nova foto
          </Link>
          <button onClick={onReset} className="btn bg-white text-ink ring-1 ring-line hover:ring-ink/30">
            Comprar mais
          </button>
        </div>
      </Card>
    )
  }

  if (payment.status !== 'pending' || left === 0) {
    return (
      <Card>
        <p className="text-xl font-semibold">{payment.status === 'pending' || payment.status === 'expired' ? 'Este Pix expirou' : 'O pagamento não foi concluído'}</p>
        <p className="mt-1 text-muted">Gere um novo Pix para continuar. Se você pagou agora há pouco, os créditos entram sozinhos em instantes.</p>
        <button onClick={onReset} className="btn mt-6 bg-brand text-white hover:bg-brand-deep">
          Gerar outro Pix
        </button>
      </Card>
    )
  }

  async function copy() {
    if (!payment?.qr_code) return
    await navigator.clipboard.writeText(payment.qr_code).catch(() => undefined)
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  const total = PIX_SECONDS
  const pct = left === null ? 100 : Math.max(0, Math.min(100, (left / total) * 100))

  return (
    <div className="rise mx-auto mt-8 max-w-3xl overflow-hidden rounded-3xl bg-white ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 pt-5 sm:px-7 sm:pt-6">
        <div>
          <p className="flex items-center gap-2 text-sm font-medium text-brand-deep">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            Aguardando o pagamento
          </p>
          <p className="display mt-1 text-3xl">
            {brl(payment.amount)} <span className="text-lg font-semibold text-muted">· {payment.credits} fotos</span>
          </p>
        </div>
        {left !== null && (
          <div className="text-right">
            <p className="text-xs text-muted">Expira em</p>
            <p className="font-mono text-xl font-semibold tabular-nums">{formatLeft(left)}</p>
          </div>
        )}
      </div>
      <div className="mx-5 mt-4 h-1 overflow-hidden rounded-full bg-[#eef4f9] sm:mx-7" aria-hidden>
        <div className="h-full rounded-full bg-brand transition-[width] duration-1000 ease-linear" style={{ width: `${pct}%` }} />
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-[240px_1fr] sm:gap-8 sm:p-7">
        {payment.qr_code_base64 && (
          <div className="mx-auto w-full max-w-[240px]">
            <div className="rounded-2xl bg-brand-soft p-3">
              <img src={`data:image/png;base64,${payment.qr_code_base64}`} alt="QR code do Pix" className="aspect-square w-full rounded-xl bg-white p-2" />
            </div>
            <p className="mt-2 flex items-center justify-center gap-1.5 text-xs text-muted">
              <PixIcon /> Pix · Mercado Pago
            </p>
          </div>
        )}
        <div className="flex flex-col">
          <ol className="space-y-3 text-[15px]">
            {['Abra o app do seu banco e entre em Pix.', 'Escaneie o QR code ou use o Pix copia e cola.', 'Confirme o pagamento. Os créditos entram aqui na hora.'].map(
              (t, i) => (
                <li key={t} className="flex gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-bold text-brand-deep">{i + 1}</span>
                  {t}
                </li>
              ),
            )}
          </ol>
          {payment.qr_code && (
            <div className="mt-6">
              <p className="text-sm font-medium text-muted">Pix copia e cola</p>
              <code className="mt-1.5 block truncate rounded-xl bg-[#f5f9fc] px-3 py-2.5 text-sm ring-1 ring-line">{payment.qr_code}</code>
              <button
                onClick={copy}
                className={`btn mt-2 w-full text-white transition ${copied ? 'bg-[#15803d] hover:bg-[#15803d]' : 'bg-ink hover:bg-black'}`}
              >
                {copied ? 'Código copiado!' : 'Copiar código Pix'}
              </button>
            </div>
          )}
          <button onClick={onReset} className="mt-auto self-start pt-5 text-sm text-muted hover:text-ink hover:underline">
            Escolher outro pacote
          </button>
        </div>
      </div>
    </div>
  )
}

function Soon() {
  return (
    <Card align="left">
      <span className="inline-flex self-start rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold tracking-wide text-brand-deep uppercase">Em breve</span>
      <p className="mt-3 text-xl font-semibold">Compra por Pix chegando</p>
      <p className="mt-1 text-muted">
        Estamos terminando o pagamento por Pix. Enquanto isso, se quiser mais créditos, escreva para{' '}
        <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand hover:underline">
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </Card>
  )
}

function Card({ children, align = 'center' }: { children: ReactNode; align?: 'center' | 'left' }) {
  return (
    <div className={`rise mx-auto mt-8 flex max-w-2xl flex-col rounded-3xl bg-white p-6 ring-1 ring-line sm:p-8 ${align === 'center' ? 'items-center text-center' : ''}`}>
      {children}
    </div>
  )
}

// Pix codes are valid for 30 minutes (config estudio.pix_minutes).
const PIX_SECONDS = 30 * 60

function PixIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden className="size-4">
      <path d="M10 1.5l3.2 3.2-2.1 2.1a1.6 1.6 0 01-2.2 0L6.8 4.7 10 1.5zm-5.3 5.3l2.1 2.1a1.6 1.6 0 010 2.2l-2.1 2.1L1.5 10l3.2-3.2zm10.6 0L18.5 10l-3.2 3.2-2.1-2.1a1.6 1.6 0 010-2.2l2.1-2.1zM10 18.5l-3.2-3.2 2.1-2.1a1.6 1.6 0 012.2 0l2.1 2.1L10 18.5z" />
    </svg>
  )
}

/** Seconds left until a moment, ticking every second; null when there is no deadline. */
function useCountdown(until: string | null) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!until) return
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [until])
  if (!until) return null
  return Math.max(0, Math.floor((new Date(until).getTime() - now) / 1000))
}

function formatLeft(s: number) {
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
