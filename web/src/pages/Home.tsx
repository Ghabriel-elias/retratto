import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, type Style } from '../lib/api'
import { useAuth } from '../lib/auth'

const STEPS = [
  { n: '1', title: 'Envie até 3 selfies', text: 'De frente, com boa luz. Pode ser do celular.' },
  { n: '2', title: 'Escolha os estilos', text: 'LinkedIn, 3x4, formatura, casual ou estúdio.' },
  { n: '3', title: 'Baixe em segundos', text: 'Cada foto fica pronta em uns 10 a 30 segundos.' },
]

export function Home() {
  const { user } = useAuth()
  const [styles, setStyles] = useState<Style[]>([])

  useEffect(() => {
    // Also wakes the free server up while the visitor reads the page.
    api.styles().then((r) => setStyles(r.styles)).catch(() => undefined)
  }, [])

  return (
    <>
      <section className="mx-auto max-w-5xl px-5 pt-16 pb-12 text-center sm:pt-24">
        <p className="mb-4 text-sm font-semibold tracking-wider text-brand-600 uppercase">Estúdio de fotos com IA</p>
        <h1 className="mx-auto max-w-3xl text-4xl leading-tight font-bold tracking-tight sm:text-6xl">
          Foto profissional a partir das suas selfies
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-black/65">
          Para o LinkedIn, o currículo ou a formatura. Sem estúdio, sem fotógrafo e sem sair de casa.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          <Link
            to={user ? '/estudio' : '/entrar'}
            className="rounded-full bg-brand-600 px-7 py-3 text-base font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            {user ? 'Ir para o meu estúdio' : 'Testar grátis'}
          </Link>
          <span className="text-sm text-black/50">5 fotos grátis ao criar a conta</span>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-4 px-5 pb-16 sm:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.n} className="rounded-2xl border border-black/5 bg-white p-6">
            <span className="grid size-9 place-items-center rounded-full bg-brand-50 font-bold text-brand-600">{s.n}</span>
            <h3 className="mt-4 font-semibold">{s.title}</h3>
            <p className="mt-1 text-sm text-black/60">{s.text}</p>
          </div>
        ))}
      </section>

      {styles.length > 0 && (
        <section className="mx-auto max-w-5xl px-5 pb-16">
          <h2 className="text-2xl font-bold tracking-tight">Estilos</h2>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {styles.map((s) => (
              <div key={s.id} className="rounded-xl border border-black/5 bg-white px-5 py-4">
                <h3 className="font-semibold">{s.name}</h3>
                <p className="text-sm text-black/60">{s.description}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-5xl px-5 pb-20">
        <div className="rounded-2xl bg-brand-50 p-6 sm:p-8">
          <h2 className="text-xl font-bold">Suas fotos, seus dados</h2>
          <ul className="mt-3 space-y-1.5 text-sm text-black/70">
            <li>• As selfies são usadas só para gerar as fotos e não ficam guardadas.</li>
            <li>• As fotos geradas são apagadas automaticamente em 72 horas. Você pode apagar antes.</li>
            <li>• Você pode excluir a sua conta a qualquer momento.</li>
          </ul>
        </div>
      </section>
    </>
  )
}
