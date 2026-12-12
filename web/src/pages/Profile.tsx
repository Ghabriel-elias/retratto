import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { creditsLabel } from '../lib/format'

export function Profile() {
  const { user, loading, signOut } = useAuth()
  const navigate = useNavigate()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  if (loading) return <p className="py-24 text-center text-muted">Carregando…</p>
  if (!user) return <Navigate to="/entrar" replace />

  async function leave() {
    await signOut()
    navigate('/')
  }

  async function deleteAccount() {
    setDeleting(true)
    setError('')
    try {
      await api.deleteAccount()
      await signOut()
      navigate('/')
    } catch (e) {
      setError((e as Error).message)
      setDeleting(false)
    }
  }

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-10 sm:py-14">
        <div className="mx-auto max-w-3xl">
        <h1 className="display text-[clamp(36px,5vw,52px)]">Meu perfil</h1>

        <Card>
          <div className="flex items-center gap-4">
            <span className="display grid size-16 shrink-0 place-items-center rounded-2xl bg-brand text-3xl text-white" aria-hidden>
              {user.name.trim().charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate text-xl font-semibold">{user.name}</p>
              <p className="truncate text-muted">{user.email}</p>
              {!user.email_verified && (
                <Link to="/estudio" className="mt-1 inline-block text-sm font-semibold text-brand hover:underline">
                  Confirmar e-mail
                </Link>
              )}
            </div>
          </div>
        </Card>

        <Card title="Créditos">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="display text-3xl">{creditsLabel(user.credits)}</p>
              <p className="mt-1 text-sm text-muted">Cada foto usa 1 crédito.</p>
            </div>
            <Link to="/estudio" className="btn bg-brand text-white hover:bg-brand-deep">
              Ir para o estúdio
            </Link>
          </div>
        </Card>

        <Card title="Sessão">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <p className="text-sm text-muted">Sair desta conta neste aparelho.</p>
            <button onClick={leave} className="btn bg-white text-ink ring-1 ring-line hover:ring-ink/30">
              Sair
            </button>
          </div>
        </Card>

        <Card title="Excluir conta">
          <p className="text-sm text-muted">Apaga sua conta, seus créditos e todas as suas fotos. Não dá para desfazer.</p>
          {confirming ? (
            <div className="rise mt-4 flex flex-wrap items-center gap-3">
              <span className="font-medium">Tem certeza?</span>
              <button disabled={deleting} onClick={deleteAccount} className="btn bg-brand-deep text-white hover:bg-ink disabled:opacity-60">
                {deleting ? 'Excluindo…' : 'Sim, excluir tudo'}
              </button>
              <button disabled={deleting} onClick={() => setConfirming(false)} className="btn text-muted hover:text-ink">
                Cancelar
              </button>
            </div>
          ) : (
            <button onClick={() => setConfirming(true)} className="mt-4 text-sm font-semibold text-brand-deep hover:underline">
              Excluir minha conta e todas as fotos
            </button>
          )}
          {error && <p className="mt-3 text-sm font-medium text-brand-deep">{error}</p>}
        </Card>
        </div>
      </div>
    </div>
  )
}

function Card({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <section className="mt-5 rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6">
      {title && <h2 className="mb-3 text-sm font-semibold tracking-wide text-muted uppercase">{title}</h2>}
      {children}
    </section>
  )
}
