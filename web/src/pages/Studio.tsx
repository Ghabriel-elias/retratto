import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { api, type Photo, type Style } from '../lib/api'
import { useAuth } from '../lib/auth'

const MAX_SELFIES = 3

export function Studio() {
  const { user, loading, setUser, signOut } = useAuth()
  const [styles, setStyles] = useState<Style[]>([])
  const [photos, setPhotos] = useState<Photo[]>([])
  const [selfies, setSelfies] = useState<File[]>([])
  const [chosen, setChosen] = useState<string[]>([])
  const [consent, setConsent] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null)

  useEffect(() => {
    if (!user) return
    api.styles().then((r) => setStyles(r.styles)).catch(() => undefined)
    api.photos().then((r) => setPhotos(r.photos)).catch(() => undefined)
  }, [user])

  const previews = useMemo(() => selfies.map((f) => URL.createObjectURL(f)), [selfies])
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews])

  if (loading) return <p className="py-20 text-center text-black/50">Carregando…</p>
  if (!user) return <Navigate to="/entrar" replace />

  const styleName = (id: string) => styles.find((s) => s.id === id)?.name ?? id
  const notEnough = chosen.length > user.credits
  const canGenerate = selfies.length > 0 && chosen.length > 0 && consent && !notEnough && !busy

  function addSelfies(files: FileList | null) {
    if (!files) return
    setSelfies((cur) => [...cur, ...Array.from(files)].slice(0, MAX_SELFIES))
  }

  function toggle(id: string) {
    setChosen((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id]))
  }

  async function generate() {
    setBusy(true)
    setMessage(null)
    try {
      const r = await api.generate(selfies, chosen)
      setUser(r.user)
      setPhotos((cur) => [...r.photos, ...cur])
      setChosen([])
      setMessage(
        r.failed.length
          ? { kind: 'error', text: `Não deu para gerar: ${r.failed.map(styleName).join(', ')}. O crédito voltou para você.` }
          : { kind: 'ok', text: 'Pronto! Suas fotos estão logo abaixo.' },
      )
    } catch (e) {
      setMessage({ kind: 'error', text: (e as Error).message })
    } finally {
      setBusy(false)
    }
  }

  async function removePhoto(id: number) {
    await api.deletePhoto(id).catch(() => undefined)
    setPhotos((cur) => cur.filter((p) => p.id !== id))
  }

  async function deleteAccount() {
    if (!window.confirm('Excluir sua conta e todas as fotos? Isso não pode ser desfeito.')) return
    await api.deleteAccount()
    await signOut()
  }

  return (
    <div className="mx-auto max-w-5xl px-5 py-10">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <h1 className="text-3xl font-bold tracking-tight">Olá, {user.name.split(' ')[0]}</h1>
        <p className="text-sm text-black/60">
          Você tem <b className="text-ink">{user.credits}</b> {user.credits === 1 ? 'crédito' : 'créditos'} (1 crédito = 1 foto)
        </p>
      </div>

      <section className="mt-8 rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="font-semibold">1. Suas selfies</h2>
        <p className="mt-1 text-sm text-black/60">Até 3 fotos de frente, com o rosto inteiro e boa luz. Evite óculos escuros e fotos de baixo para cima.</p>
        <div className="mt-4 flex flex-wrap gap-3">
          {previews.map((src, i) => (
            <div key={src} className="relative">
              <img src={src} alt="" className="size-28 rounded-xl object-cover" />
              <button
                onClick={() => setSelfies((cur) => cur.filter((_, j) => j !== i))}
                className="absolute -top-2 -right-2 grid size-6 place-items-center rounded-full bg-ink text-xs text-white"
                aria-label="Remover selfie"
              >
                ✕
              </button>
            </div>
          ))}
          {selfies.length < MAX_SELFIES && (
            <label className="grid size-28 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-black/15 text-center text-sm text-black/50 hover:border-brand-500 hover:text-brand-600">
              + Adicionar
              <input type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => { addSelfies(e.target.files); e.target.value = '' }} />
            </label>
          )}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-black/5 bg-white p-6">
        <h2 className="font-semibold">2. Estilos</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {styles.map((s) => {
            const on = chosen.includes(s.id)
            return (
              <button
                key={s.id}
                onClick={() => toggle(s.id)}
                className={`rounded-xl border px-4 py-3 text-left transition ${on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-100' : 'border-black/10 hover:border-black/25'}`}
              >
                <span className="font-medium">{s.name}</span>
                <span className="block text-sm text-black/55">{s.description}</span>
              </button>
            )
          })}
        </div>
      </section>

      <section className="mt-4 rounded-2xl border border-black/5 bg-white p-6">
        <label className="flex items-start gap-3 text-sm text-black/70">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} className="mt-0.5 size-4 accent-brand-600" />
          <span>
            Autorizo o uso das minhas selfies só para gerar estas fotos. As selfies não ficam guardadas e as fotos geradas são apagadas em 72 horas.
          </span>
        </label>
        <div className="mt-5 flex flex-wrap items-center gap-4">
          <button
            disabled={!canGenerate}
            onClick={generate}
            className="rounded-full bg-brand-600 px-6 py-2.5 font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy ? 'Gerando… (10 a 30 s)' : `Gerar ${chosen.length || ''} ${chosen.length === 1 ? 'foto' : 'fotos'}`}
          </button>
          {notEnough && <span className="text-sm text-red-700">Créditos insuficientes para {chosen.length} fotos.</span>}
        </div>
        {message && (
          <p className={`mt-4 rounded-lg px-3 py-2 text-sm ${message.kind === 'ok' ? 'bg-brand-50 text-brand-700' : 'bg-red-50 text-red-700'}`}>{message.text}</p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-bold tracking-tight">Suas fotos</h2>
        {photos.length === 0 ? (
          <p className="mt-3 text-sm text-black/50">Nenhuma foto ainda.</p>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {photos.map((p) => (
              <PhotoCard key={p.id} photo={p} label={styleName(p.style)} onDelete={() => removePhoto(p.id)} />
            ))}
          </div>
        )}
      </section>

      <p className="mt-14 text-center">
        <button onClick={deleteAccount} className="text-xs text-black/40 hover:text-red-700 hover:underline">
          Excluir minha conta e todas as fotos
        </button>
      </p>
    </div>
  )
}

function PhotoCard({ photo, label, onDelete }: { photo: Photo; label: string; onDelete: () => void }) {
  const [src, setSrc] = useState<string>()

  useEffect(() => {
    let url: string | undefined
    api.photoBlob(photo.id).then((b) => { url = URL.createObjectURL(b); setSrc(url) }).catch(() => undefined)
    return () => { if (url) URL.revokeObjectURL(url) }
  }, [photo.id])

  const [hoursLeft] = useState(() => Math.max(0, Math.round((new Date(photo.expires_at).getTime() - Date.now()) / 3_600_000)))

  return (
    <figure className="overflow-hidden rounded-xl border border-black/5 bg-white">
      {src ? <img src={src} alt={label} className="aspect-[3/4] w-full object-cover" /> : <div className="aspect-[3/4] animate-pulse bg-black/5" />}
      <figcaption className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
        <span>
          <b className="font-medium">{label}</b>
          <span className="block text-xs text-black/45">apaga em {hoursLeft} h</span>
        </span>
        <span className="flex gap-3">
          {src && (
            <a href={src} download={`retratto-${photo.style}-${photo.id}.jpg`} className="font-medium text-brand-600 hover:underline">
              Baixar
            </a>
          )}
          <button onClick={onDelete} className="text-black/45 hover:text-red-700">Apagar</button>
        </span>
      </figcaption>
    </figure>
  )
}
