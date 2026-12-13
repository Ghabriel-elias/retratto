import { Link } from 'react-router-dom'
import { Eyebrow } from '../components/Sections'
import { useAuth } from '../lib/auth'
import { examplePhoto, exampleSelfie, PEOPLE } from '../lib/examples'
import { LANDINGS, type Landing } from '../lib/landing'
import { rememberOccasion } from '../lib/wanted'

// A page for one search ("foto de formatura", "foto para advogados"...): what the photo looks like, what can be
// chosen, where to use it, and a button that opens the studio with this occasion already in the order.
export function OccasionPage({ page }: { page: Landing }) {
  const { user } = useAuth()
  const cta = user ? '/estudio' : '/entrar?modo=criar'
  const start = () => rememberOccasion(page.occasion)

  return (
    <>
      <section className="bg-brand pb-14 text-white sm:pb-20">
        <div className="wrap pt-6 sm:pt-10">
          <nav aria-label="Você está em" className="text-sm text-white/80">
            <Link to="/" className="hover:text-white hover:underline">Início</Link>
            <span aria-hidden="true" className="mx-2">›</span>
            <span aria-current="page">{page.name}</span>
          </nav>
          <div className="mt-6 grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)]">
            <div>
              <h1 className="display max-w-[18ch] text-[clamp(40px,5.6vw,76px)]">{page.h1}</h1>
              <p className="mt-5 max-w-xl text-lg text-white/90">{page.lead}</p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link to={cta} onClick={start} className="btn bg-white px-7 text-[17px] text-ink shadow-[0_6px_0_var(--color-brand-deep)] hover:bg-brand-soft">
                  {user ? 'Criar esta foto' : 'Testar com 1 foto grátis'}
                </Link>
                <span className="text-sm text-white/80">Pronta em 10 a 30 segundos</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              {PEOPLE.map((p, i) => (
                <figure key={p.id} className={i === 0 ? '-rotate-2' : 'mt-8 rotate-2'}>
                  <div className="relative">
                    <div className="print absolute -top-4 -left-3 z-10 w-[38%] -rotate-6">
                      <img src={exampleSelfie(p.id)} alt={`Selfie de celular de ${p.name}, usada como base`} width={600} height={804} />
                    </div>
                    <div className="print">
                      <img
                        src={examplePhoto(p.id, page.occasion)}
                        alt={`${page.name} de ${p.name} gerada por IA a partir da selfie`}
                        width={600}
                        height={804}
                        fetchPriority={i === 0 ? 'high' : undefined}
                      />
                    </div>
                  </div>
                  <figcaption className="mt-2 text-center text-sm text-white/80">{p.name}: selfie e resultado</figcaption>
                </figure>
              ))}
            </div>
          </div>
          <p className="mt-6 text-xs text-white/70">Ana e João são pessoas fictícias, criadas por IA para os exemplos.</p>
        </div>
      </section>

      <section className="wrap py-16 sm:py-20">
        <Eyebrow>Você escolhe</Eyebrow>
        <h2 className="display mt-3 max-w-[22ch] text-[clamp(32px,4.4vw,50px)]">Monte a foto do seu jeito</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          <Options title="Fundo" items={page.backgrounds} />
          <Options title="Roupa" items={page.outfits} />
          <Options title="Expressão" items={page.expressions} />
        </div>
        <p className="mt-5 text-muted">Sem ideia? No estúdio, o botão Aleatório sorteia uma combinação para você.</p>
      </section>

      <section className="bg-[#f5f9fc] py-16 sm:py-20">
        <div className="wrap grid gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>Onde usar</Eyebrow>
            <h2 className="display mt-3 text-[clamp(30px,4vw,44px)]">Feita para aparecer</h2>
            <ul className="mt-6 space-y-3">
              {page.uses.map((u) => (
                <li key={u} className="flex gap-3 text-lg">
                  <span aria-hidden="true" className="mt-1 grid size-6 shrink-0 place-items-center rounded-full bg-brand text-sm text-white">✓</span>
                  {u}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <Eyebrow>Dicas</Eyebrow>
            <h2 className="display mt-3 text-[clamp(30px,4vw,44px)]">Para o melhor resultado</h2>
            <ol className="mt-6 space-y-4">
              {page.tips.map((t, i) => (
                <li key={t} className="flex gap-4">
                  <span className="display grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-lg text-brand-deep">{i + 1}</span>
                  <span className="pt-1 text-muted">{t}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="wrap py-16 sm:py-20">
        <Eyebrow>Como funciona</Eyebrow>
        <h2 className="display mt-3 text-[clamp(32px,4.4vw,50px)]">Três passos, menos de um minuto</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {[
            ['Envie até 3 selfies', 'De frente, com o rosto inteiro e boa luz. Quanto mais ângulos, mais a foto fica parecida com você.'],
            [`Escolha ${page.name.toLowerCase()}`, 'Defina fundo, roupa e expressão, ou deixe o Aleatório escolher. Pode pedir várias versões de uma vez.'],
            ['Baixe a sua foto', 'Em 10 a 30 segundos ela fica pronta. As fotos ficam disponíveis por 48 horas e depois são apagadas.'],
          ].map(([t, d], i) => (
            <li key={t} className="rounded-[22px] border-2 border-ink p-6">
              <span className="display text-4xl text-brand">{i + 1}</span>
              <h3 className="mt-3 text-xl font-semibold">{t}</h3>
              <p className="mt-2 text-muted">{d}</p>
            </li>
          ))}
        </ol>

        <div className="mt-10 rounded-[22px] bg-brand-soft p-6 sm:flex sm:items-center sm:justify-between sm:gap-6 sm:p-8">
          <div>
            <p className="display text-2xl text-ink">A primeira foto é grátis</p>
            <p className="mt-1 text-muted">Depois, 5 fotos por R$ 10 ou 10 fotos por R$ 15, pagos por Pix. Os créditos não vencem.</p>
          </div>
          <Link to={cta} onClick={start} className="btn mt-5 shrink-0 bg-brand px-7 text-white hover:bg-brand-deep sm:mt-0">
            {user ? 'Criar esta foto' : 'Criar conta grátis'}
          </Link>
        </div>
      </section>

      <section className="wrap pb-16 sm:pb-20">
        <Eyebrow>Dúvidas</Eyebrow>
        <h2 className="display mt-3 text-[clamp(32px,4.4vw,50px)]">Perguntas frequentes</h2>
        <div className="mt-8 border-b-2 border-ink">
          {page.faq.map(([q, a], i) => (
            <details key={q} name="faq" open={i === 0} className="faq group border-t-2 border-ink">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold transition-colors hover:text-brand [&::-webkit-details-marker]:hidden">
                <h3>{q}</h3>
                <span
                  aria-hidden="true"
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xl leading-none text-brand-deep transition-transform duration-200 group-open:rotate-45"
                >
                  +
                </span>
              </summary>
              <p className="-mt-1 max-w-3xl pr-12 pb-6 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <OccasionLinks current={page.slug} title="Fotos para outras ocasiões" />
    </>
  )
}

function Options({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-[22px] border border-line bg-white p-6">
      <h3 className="text-lg font-semibold">{title}</h3>
      <ul className="mt-4 flex flex-wrap gap-2">
        {items.map((it) => (
          <li key={it} className="rounded-full bg-brand-soft px-3 py-1.5 text-sm font-medium text-brand-deep">{it}</li>
        ))}
      </ul>
    </div>
  )
}

// Links to every occasion page: how visitors (and search engines) find them from anywhere on the site.
export function OccasionLinks({ current, title }: { current?: string; title: string }) {
  return (
    <section className="bg-[#f5f9fc] py-16 sm:py-20">
      <div className="wrap">
        <Eyebrow>Ocasiões</Eyebrow>
        <h2 className="display mt-3 text-[clamp(32px,4.4vw,50px)]">{title}</h2>
        <ul className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {LANDINGS.filter((l) => l.slug !== current).map((l) => (
            <li key={l.slug}>
              <Link to={'/' + l.slug} className="group flex items-center gap-3 rounded-2xl bg-white p-2.5 pr-4 ring-1 ring-line transition hover:-translate-y-0.5 hover:ring-2 hover:ring-brand">
                <img src={examplePhoto('ana', l.occasion)} alt="" width={600} height={804} loading="lazy" className="h-16 w-12 shrink-0 rounded-lg object-cover" />
                <span className="text-sm font-semibold leading-snug group-hover:text-brand">{l.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
