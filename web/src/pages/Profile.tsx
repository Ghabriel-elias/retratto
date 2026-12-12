import { useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { creditsLabel } from '../lib/format'
import { Bone, ProfileSkeleton } from '../components/Skeletons'
import { usePhotos } from '../lib/queries'

export function Profile() {
  const { user, loading, signOut } = useAuth()
  const navigate = useNavigate()
  const photos = usePhotos(Boolean(user))
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  if (loading) return <ProfileSkeleton />
  if (!user) return <Navigate to="/entrar" replace />

  const first = user.name.trim().split(' ')[0]
  const count = photos.data?.length

  function back() {
    // Came from another page of the site: go back to it. Opened directly: go to the studio.
    if ((window.history.state?.idx ?? 0) > 0) navigate(-1)
    else navigate('/estudio')
  }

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
      <div className="wrap py-8 sm:py-12">
        <div className="mx-auto max-w-xl">
          <button onClick={back} className="-ml-1 inline-flex min-h-10 items-center gap-1 pr-2 text-sm font-medium text-muted transition hover:text-ink">
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-5">
              <path d="M12.5 4.5L7 10l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Voltar
          </button>

          <div className="mt-4 flex items-center gap-4">
            <span className="display grid size-16 shrink-0 place-items-center rounded-full bg-brand text-3xl text-white" aria-hidden>
              {first.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <h1 className="display truncate text-[clamp(30px,5vw,40px)] leading-tight">{user.name}</h1>
              <p className="truncate text-muted">{user.email}</p>
            </div>
          </div>

          <Group>
            <Row label="Créditos" value={creditsLabel(user.credits)} />
            <Row label="Minhas fotos" value={count === undefined ? <Bone className="h-4 w-14" /> : count === 0 ? 'Nenhuma' : `${count} ${count === 1 ? 'foto' : 'fotos'}`} to="/fotos" />
            <Row label="Nova foto" value="Montar e gerar" to="/estudio" />
            <Row label="E-mail" value={user.email_verified ? 'Confirmado' : 'Não confirmado'} to={user.email_verified ? undefined : '/estudio'} />
          </Group>

          <Group>
            <button onClick={leave} className="flex min-h-14 w-full items-center px-5 text-left font-medium transition hover:bg-[#f5f9fc]">
              Sair da conta
            </button>
          </Group>

          <div className="mt-8 px-1">
            {confirming ? (
              <div className="rise rounded-2xl bg-white p-5 ring-1 ring-line">
                <p className="font-semibold">Excluir tudo mesmo, {first}?</p>
                <p className="mt-0.5 text-sm text-muted">Sua conta, seus créditos e suas fotos somem na hora. Não dá para desfazer.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button disabled={deleting} onClick={deleteAccount} className="btn min-h-10 bg-ink px-5 text-sm text-white hover:bg-black disabled:opacity-60">
                    {deleting ? 'Excluindo…' : 'Sim, excluir tudo'}
                  </button>
                  <button disabled={deleting} onClick={() => setConfirming(false)} className="btn min-h-10 bg-white px-5 text-sm text-muted ring-1 ring-line hover:text-ink">
                    Cancelar
                  </button>
                </div>
                {error && <p className="mt-3 text-sm font-medium text-brand-deep">{error}</p>}
              </div>
            ) : (
              <button onClick={() => setConfirming(true)} className="text-sm text-muted underline-offset-2 hover:text-ink hover:underline">
                Excluir minha conta
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

function Group({ children }: { children: ReactNode }) {
  return <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">{children}</div>
}

function Row({ label, value, to }: { label: string; value: ReactNode; to?: string }) {
  const inner = (
    <>
      <span className="font-medium">{label}</span>
      <span className="ml-auto truncate text-muted">{value}</span>
      {to && (
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-4 shrink-0 text-muted">
          <path d="M7.5 4.5L13 10l-5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </>
  )
  const cls = 'flex min-h-14 items-center gap-3 px-5'
  return to ? (
    <Link to={to} className={`${cls} transition hover:bg-[#f5f9fc]`}>
      {inner}
    </Link>
  ) : (
    <div className={cls}>{inner}</div>
  )
}
