import { Link, Navigate } from 'react-router-dom'
import { Bone } from '../components/Skeletons'
import { useAuth } from '../lib/auth'
import { creditsLabel } from '../lib/format'
import { CONTACT_EMAIL } from '../lib/legal'

// Buying is not live yet: payment (Pix) and prices are still to be defined.
export function Credits() {
  const { user, loading } = useAuth()

  if (!loading && !user) return <Navigate to="/entrar" replace />

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-10 sm:py-14">
        <div className="mx-auto max-w-xl">
          <h1 className="display text-[clamp(36px,5vw,52px)]">Comprar créditos</h1>
          <p className="mt-1 text-muted">Cada crédito vira uma foto pronta, no estilo que você escolher.</p>

          <div className="mt-8 flex items-center justify-between rounded-2xl bg-white px-5 py-4 ring-1 ring-line">
            <span className="font-medium">Seu saldo</span>
            {user ? <span className="font-semibold text-brand-deep">{creditsLabel(user.credits)}</span> : <Bone className="h-5 w-24" />}
          </div>

          <div className="mt-4 rounded-2xl bg-white p-6 ring-1 ring-line">
            <span className="inline-flex rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold tracking-wide text-brand-deep uppercase">Em breve</span>
            <p className="mt-3 text-xl font-semibold">Compra por Pix chegando</p>
            <p className="mt-1 text-muted">
              Estamos terminando o pagamento por Pix. Enquanto isso, se quiser mais créditos, escreva para{' '}
              <a href={`mailto:${CONTACT_EMAIL}`} className="font-medium text-brand hover:underline">
                {CONTACT_EMAIL}
              </a>
              .
            </p>
            <Link to="/fotos" className="btn mt-6 bg-white text-ink ring-1 ring-line hover:ring-ink/30">
              Ver minhas fotos
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
