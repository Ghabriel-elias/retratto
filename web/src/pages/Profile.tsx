import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, type Photo } from '../lib/api'
import { useAuth } from '../lib/auth'
import { creditsLabel } from '../lib/format'

export function Profile() {
  const { user, loading, signOut } = useAuth()
  const navigate = useNavigate()
  const [photos, setPhotos] = useState<Photo[]>()
  const [cover, setCover] = useState<string>()
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    api
      .photos()
      .then((r) => setPhotos(r.photos))
      .catch(() => setPhotos([]))
  }, [user])

  // The newest photo doubles as the profile picture, printed like the rest of the site.
  const newest = photos?.[0]?.id
  useEffect(() => {
    if (!newest) return
    let url: string | undefined
    api
      .photoBlob(newest)
      .then((b) => {
        url = URL.createObjectURL(b)
        setCover(url)
      })
      .catch(() => undefined)
    return () => {
      if (url) URL.revokeObjectURL(url)
    }
  }, [newest])

  if (loading) return <p className="py-24 text-center text-muted">Carregando…</p>
  if (!user) return <Navigate to="/entrar" replace />

  const first = user.name.trim().split(' ')[0]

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
    <div className="bg-[#f5f9fc] pb-16">
      <div className="bg-brand pb-24 text-white">
        <div className="wrap pt-6">
          <div className="mx-auto max-w-3xl">
            <button onClick={back} className="inline-flex items-center gap-1.5 text-sm font-medium text-white/80 transition hover:text-white">
              <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden className="size-4">
                <path d="M12.5 4.5L7 10l5.5 5.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Voltar
            </button>
            <div className="mt-8 flex items-center gap-5 sm:gap-7">
              <div className="print w-24 shrink-0 -rotate-3 sm:w-28">
                {cover ? (
                  <img src={cover} alt="" className="develop" />
                ) : (
                  <span className="display grid aspect-[3/4] place-items-center bg-brand-soft text-5xl text-brand">{first.charAt(0).toUpperCase()}</span>
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-white/75">Meu perfil</p>
                <h1 className="display truncate text-[clamp(34px,6vw,56px)] leading-none">{user.name}</h1>
                <p className="mt-2 truncate text-white/80">{user.email}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="wrap -mt-14">
        <div className="mx-auto grid max-w-3xl gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <Stat
              label="Créditos"
              value={creditsLabel(user.credits)}
              note="Cada foto usa 1 crédito."
              action={
                <Link to="/estudio" className="btn min-h-10 bg-brand px-5 text-sm text-white hover:bg-brand-deep">
                  Criar fotos
                </Link>
              }
            />
            <Stat
              label="Fotos guardadas"
              value={photos === undefined ? '…' : photos.length === 0 ? 'Nenhuma' : `${photos.length} ${photos.length === 1 ? 'foto' : 'fotos'}`}
              note="Ficam disponíveis por 72 horas."
              action={
                photos?.length ? (
                  <Link to="/estudio" className="btn min-h-10 bg-white px-5 text-sm text-ink ring-1 ring-line hover:ring-ink/30">
                    Ver minhas fotos
                  </Link>
                ) : undefined
              }
            />
          </div>

          <section className="overflow-hidden rounded-2xl bg-white ring-1 ring-line">
            <h2 className="px-5 pt-5 text-lg font-semibold sm:px-6">Conta</h2>
            <Row title="E-mail" text={user.email_verified ? 'Confirmado' : 'Ainda não confirmado'}>
              {!user.email_verified && (
                <Link to="/estudio" className="text-sm font-semibold text-brand hover:underline">
                  Confirmar
                </Link>
              )}
            </Row>
            <Row title="Sair" text="Encerra a sessão neste aparelho.">
              <button onClick={leave} className="btn min-h-10 bg-white px-5 text-sm text-ink ring-1 ring-line hover:ring-ink/30">
                Sair
              </button>
            </Row>
            <Row title="Excluir conta" text="Apaga sua conta, seus créditos e todas as fotos. Não dá para desfazer.">
              {!confirming && (
                <button onClick={() => setConfirming(true)} className="btn min-h-10 bg-white px-5 text-sm text-brand-deep ring-1 ring-line hover:ring-brand-deep/40">
                  Excluir
                </button>
              )}
            </Row>
            {confirming && (
              <div className="rise border-t border-line bg-brand-soft/60 px-5 py-4 sm:px-6">
                <p className="font-semibold">Excluir tudo mesmo, {first}?</p>
                <p className="mt-0.5 text-sm text-muted">Sua conta, seus créditos e suas fotos somem na hora.</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button disabled={deleting} onClick={deleteAccount} className="btn min-h-10 bg-ink px-5 text-sm text-white hover:bg-black disabled:opacity-60">
                    {deleting ? 'Excluindo…' : 'Sim, excluir tudo'}
                  </button>
                  <button disabled={deleting} onClick={() => setConfirming(false)} className="btn min-h-10 bg-white px-5 text-sm text-muted ring-1 ring-line hover:text-ink">
                    Cancelar
                  </button>
                </div>
                {error && <p className="mt-3 text-sm font-medium text-brand-deep">{error}</p>}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

function Stat({ label, value, note, action }: { label: string; value: string; note: string; action?: ReactNode }) {
  return (
    <section className="flex flex-col rounded-2xl bg-white p-5 shadow-[0_18px_40px_-28px_rgb(3_30_50/0.5)] ring-1 ring-line sm:p-6">
      <h2 className="text-sm font-medium text-muted">{label}</h2>
      <p className="display mt-1 text-[32px] leading-tight">{value}</p>
      <p className="mt-1 text-sm text-muted">{note}</p>
      {action && <div className="mt-auto pt-4">{action}</div>}
    </section>
  )
}

function Row({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-line px-5 py-4 first-of-type:border-t-0 sm:px-6">
      <div className="min-w-0">
        <p className="font-medium">{title}</p>
        <p className="text-sm text-muted">{text}</p>
      </div>
      {children}
    </div>
  )
}
