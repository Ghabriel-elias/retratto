import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { Bone } from '../components/Skeletons'
import { api, type Package, type Payment, type User } from '../lib/api'
import { useAuth } from '../lib/auth'
import { brl, creditsLabel } from '../lib/format'
import { CONTACT_EMAIL } from '../lib/legal'
import { usePlans } from '../lib/queries'

export function Credits() {
  const { user, loading } = useAuth()
  const plans = usePlans()
  const [params, setParams] = useSearchParams()
  const paymentId = Number(params.get('pagamento')) || null

  if (!loading && !user) return <Navigate to="/entrar" replace />

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-10 sm:py-14">
        <div className="mx-auto max-w-2xl">
          <h1 className="display text-[clamp(36px,5vw,52px)]">Comprar créditos</h1>
          <p className="mt-1 text-muted">Cada crédito vira uma foto pronta, no estilo que você escolher. Pagamento por Pix.</p>

          <div className="mt-8 flex items-center justify-between rounded-2xl bg-white px-5 py-4 ring-1 ring-line">
            <span className="font-medium">Seu saldo</span>
            {user ? <span className="font-semibold text-brand-deep">{creditsLabel(user.credits)}</span> : <Bone className="h-5 w-24" />}
          </div>

          {paymentId ? (
            <PixPanel id={paymentId} onReset={() => setParams({}, { replace: true })} />
          ) : plans.isPending || !user ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <Bone className="h-36 rounded-2xl" />
              <Bone className="h-36 rounded-2xl" />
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

function Shop({ user, packages, onPayment }: { user: User; packages: Package[]; onPayment: (p: Payment) => void }) {
  const qc = useQueryClient()
  const [chosen, setChosen] = useState(packages[packages.length - 1]?.id)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pkg = packages.find((p) => p.id === chosen)
  const base = Math.max(...packages.map((p) => p.price / p.credits))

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
    <div className="mt-4">
      <div role="radiogroup" aria-label="Pacotes" className="grid gap-3 sm:grid-cols-2">
        {packages.map((p) => {
          const each = p.price / p.credits
          const saving = Math.round((1 - each / base) * 100)
          const on = p.id === chosen
          return (
            <button
              key={p.id}
              role="radio"
              aria-checked={on}
              onClick={() => setChosen(p.id)}
              className={`relative rounded-2xl bg-white p-5 text-left transition ${
                on ? 'ring-2 ring-brand' : 'ring-1 ring-line hover:ring-ink/25'
              }`}
            >
              <span className="flex items-start justify-between gap-3">
                <span className="display text-4xl leading-none">{p.credits}</span>
                <span
                  aria-hidden
                  className={`grid size-6 shrink-0 place-items-center rounded-full ring-2 transition ${on ? 'bg-brand ring-brand' : 'ring-line'}`}
                >
                  {on && <span className="size-2 rounded-full bg-white" />}
                </span>
              </span>
              <span className="mt-1 block font-semibold">fotos</span>
              <span className="mt-4 flex items-end justify-between gap-2">
                <span>
                  <span className="block text-2xl font-bold">{brl(p.price)}</span>
                  <span className="text-sm text-muted">{brl(each)} por foto</span>
                </span>
                {saving > 0 && (
                  <span className="rounded-full bg-[#fef3c7] px-2.5 py-1 text-xs font-semibold text-[#92400e]">Economize {saving}%</span>
                )}
              </span>
            </button>
          )
        })}
      </div>

      {user.email_verified ? (
        <button disabled={busy || !pkg} onClick={buy} className="btn mt-5 w-full bg-brand text-white hover:bg-brand-deep disabled:opacity-60">
          <PixIcon />
          {busy ? 'Gerando o Pix…' : pkg ? `Pagar ${brl(pkg.price)} com Pix` : 'Escolha um pacote'}
        </button>
      ) : (
        <p className="mt-5 rounded-2xl bg-white p-5 text-muted ring-1 ring-line">
          Confirme seu e-mail antes de comprar.{' '}
          <Link to="/estudio" className="font-semibold text-brand hover:underline">
            Confirmar agora
          </Link>
        </p>
      )}
      {error && <p className="mt-3 text-sm font-medium text-brand-deep">{error}</p>}
      <p className="mt-4 text-center text-sm text-muted">
        Os créditos entram na hora em que o Pix é pago e não vencem. Créditos não usados podem ser reembolsados em até 7 dias.
      </p>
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

  if (!payment) return <Bone className="mt-4 h-96 rounded-2xl" />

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
        <p className="mt-1 text-muted">Nenhum valor foi cobrado. Gere um novo Pix para continuar.</p>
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

  return (
    <div className="rise mt-4 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
        <div>
          <p className="font-semibold">
            {payment.credits} fotos · {brl(payment.amount)}
          </p>
          <p className="flex items-center gap-2 text-sm text-muted">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand opacity-60" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            Aguardando o pagamento
          </p>
        </div>
        {left !== null && (
          <span className="rounded-full bg-[#f5f9fc] px-3 py-1 font-mono text-sm font-semibold tabular-nums" title="Tempo para pagar">
            {formatLeft(left)}
          </span>
        )}
      </div>

      <div className="grid gap-6 p-5 sm:grid-cols-[220px_1fr] sm:p-6">
        {payment.qr_code_base64 && (
          <img
            src={`data:image/png;base64,${payment.qr_code_base64}`}
            alt="QR code do Pix"
            className="mx-auto size-[220px] rounded-xl ring-1 ring-line"
          />
        )}
        <div className="flex flex-col">
          <ol className="space-y-2 text-[15px]">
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
            <div className="mt-5">
              <p className="text-sm font-medium text-muted">Pix copia e cola</p>
              <div className="mt-1.5 flex gap-2">
                <code className="min-w-0 flex-1 truncate rounded-xl bg-[#f5f9fc] px-3 py-2.5 text-sm ring-1 ring-line">{payment.qr_code}</code>
                <button onClick={copy} className="btn min-h-10 shrink-0 bg-ink px-4 text-sm text-white hover:bg-black">
                  {copied ? 'Copiado!' : 'Copiar'}
                </button>
              </div>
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
      <span className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold tracking-wide text-brand-deep uppercase">Em breve</span>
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
    <div className={`rise mt-4 flex flex-col rounded-2xl bg-white p-6 ring-1 ring-line sm:p-8 ${align === 'center' ? 'items-center text-center' : ''}`}>
      {children}
    </div>
  )
}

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
