import { Link, Navigate } from 'react-router-dom'
import { PhotoCard } from '../components/PhotoViews'
import { useAuth } from '../lib/auth'
import { useDeletePhoto, usePhotos, useStyles } from '../lib/queries'

export function Photos() {
  const { user, loading } = useAuth()
  const photos = usePhotos(Boolean(user))
  const { data: catalog } = useStyles(Boolean(user))
  const deletePhoto = useDeletePhoto()

  if (loading) return <p className="py-24 text-center text-muted">Carregando…</p>
  if (!user) return <Navigate to="/entrar" replace />

  const list = photos.data ?? []

  return (
    <div className="bg-[#f5f9fc]">
      <div className="wrap py-10 sm:py-14">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="display text-[clamp(36px,5vw,52px)]">Minhas fotos</h1>
            <p className="mt-1 text-muted">Cada foto fica disponível por 72 horas. Baixe as que quiser guardar.</p>
          </div>
          {list.length > 0 && (
            <Link to="/estudio" className="btn min-h-10 bg-brand px-5 text-sm text-white hover:bg-brand-deep">
              Fazer mais fotos
            </Link>
          )}
        </div>

        {photos.isPending ? (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="print">
                <div className="developing" />
              </div>
            ))}
          </div>
        ) : photos.isError ? (
          <p className="mt-8 rounded-2xl bg-white p-6 text-muted ring-1 ring-line">
            Não deu para carregar suas fotos agora.{' '}
            <button onClick={() => photos.refetch()} className="font-semibold text-brand hover:underline">
              Tentar de novo
            </button>
          </p>
        ) : list.length === 0 ? (
          <div className="mt-8 flex flex-col items-center rounded-3xl bg-white px-6 py-14 text-center ring-1 ring-line">
            <div className="print w-24 -rotate-3">
              <div className="developing" />
            </div>
            <p className="mt-6 text-xl font-semibold">Nenhuma foto por aqui ainda</p>
            <p className="mt-1 max-w-sm text-muted">As fotos que você revelar no estúdio aparecem aqui.</p>
            <Link to="/estudio" className="btn mt-6 bg-brand text-white hover:bg-brand-deep">
              Ir para o estúdio
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
            {list.map((p) => (
              <PhotoCard
                key={p.id}
                photo={p}
                label={p.label ?? catalog?.occasions.find((o) => o.id === p.style)?.name ?? p.style}
                onDelete={() => deletePhoto.mutate(p.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
