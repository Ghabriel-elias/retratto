import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Compare, Eyebrow, Everywhere, Trust } from '../components/Sections'
import { Features } from '../components/Features'
import { HowItWorks } from '../components/HowItWorks'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { examplePhoto, exampleSelfie, PEOPLE, STYLE_INFO, STYLE_ORDER, type ExamplePerson } from '../lib/examples'

const FAQ = [
  ['A foto fica parecida comigo?', 'A IA mantém seus traços, tom de pele, barba e cabelo. Com selfies de frente e boa luz o resultado fica melhor. Se algum estilo falhar, o crédito volta para você.'],
  ['O que acontece com as minhas selfies?', 'São usadas só para gerar as fotos e não ficam guardadas. As fotos prontas ficam em Minhas fotos por 72 horas e depois são apagadas.'],
  ['Quais estilos existem?', 'São 15 ocasiões, entre elas LinkedIn, 3x4, formatura, saúde, advocacia, imóveis, beleza, tecnologia, gastronomia e agro. Em cada uma você escolhe o fundo, a roupa e a expressão, o que dá mais de 450 combinações. Sem ideia? O botão Aleatório monta uma para você.'],
  ['Quanto custa?', 'Toda conta nova ganha 1 foto grátis, no estilo que você quiser, depois de confirmar o e-mail. Depois, cada foto usa 1 crédito, e você compra créditos por Pix: 5 fotos por R$ 10 ou 10 fotos por R$ 15. Os créditos não vencem.'],
  ['Serve para RG ou passaporte?', 'Não. A foto 3x4 é para currículo, crachá e cadastros. Documentos oficiais pedem a foto tirada pelo próprio órgão.'],
  ['Quanto tempo demora?', 'De 10 a 30 segundos por pedido. Se ninguém usou o site nos últimos minutos, o primeiro acesso pode levar até um minuto.'],
  ['Posso apagar a minha conta?', 'Sim, a qualquer momento, no menu da sua conta (toque na sua inicial, no topo da página). A conta e todas as fotos são excluídas na hora.'],
]

export function Home() {
  const { user } = useAuth()
  const [person, setPerson] = useState<ExamplePerson>('ana')
  const cta = user ? '/estudio' : '/entrar'

  useEffect(() => {
    // The free server sleeps when idle; start waking it while the visitor reads.
    api.wake()
  }, [])

  return (
    <>
      <section className="bg-brand pb-14 text-white sm:pb-20">
        <div className="wrap pt-8 sm:pt-12">
          <div className="grid items-end gap-8 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div>
              <h1 className="display max-w-[15ch] text-[clamp(46px,6.6vw,92px)]">Da selfie ao retrato profissional</h1>
              <p className="mt-5 max-w-xl text-lg text-white/90">
                Envie uma selfie do celular e receba fotos para LinkedIn, currículo, 3x4 e formatura em segundos.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link to={cta} className="btn bg-white px-7 text-[17px] text-ink shadow-[0_6px_0_var(--color-brand-deep)] hover:bg-brand-soft">
                  {user ? 'Nova foto' : 'Testar com 1 foto grátis'}
                </Link>
                <span className="text-sm text-white/80">Sem cartão de crédito</span>
              </div>
            </div>
            <dl className="grid grid-cols-3 gap-3 lg:grid-cols-1 lg:gap-5 lg:pb-2">
              {[
                ['10 a 30 s', 'por pedido'],
                ['450+', 'combinações de estilo'],
                ['72 h', 'e as fotos são apagadas'],
              ].map(([v, l]) => (
                <div key={v} className="border-l-2 border-white/40 pl-3">
                  <dt className="display text-[clamp(22px,3vw,32px)]">{v}</dt>
                  <dd className="text-sm text-white/80">{l}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="mt-12 flex flex-wrap items-center gap-3 text-sm">
            <span className="text-white/80">Ver exemplo com</span>
            {PEOPLE.map((p) => (
              <button
                key={p.id}
                onClick={() => setPerson(p.id)}
                aria-pressed={person === p.id}
                className={`min-h-10 rounded-full px-5 font-semibold transition ${
                  person === p.id
                    ? 'bg-white text-brand-deep shadow-[0_3px_0_var(--color-brand-deep)]'
                    : 'bg-white/15 text-white ring-1 ring-white/40 hover:-translate-y-0.5 hover:bg-white/30 hover:ring-2 hover:ring-white'
                }`}
              >
                {p.name}
              </button>
            ))}
            <span className="text-white/70">Pessoas fictícias, criadas por IA para os exemplos.</span>
          </div>

          <BoothStrip person={person} />
        </div>
      </section>

      <section id="como-funciona" className="wrap scroll-mt-4 py-16 sm:py-24">
        <Eyebrow>Como funciona</Eyebrow>
        <h2 className="display mt-3 max-w-[22ch] text-[clamp(36px,5vw,56px)]">Três passos, menos de um minuto</h2>
        <HowItWorks />
      </section>

      <Everywhere />

      <Features />

      <Compare />

      <Trust />

      <section id="duvidas" className="wrap scroll-mt-4 py-16 sm:py-24">
        <Eyebrow>Dúvidas</Eyebrow>
        <h2 className="display mt-3 text-[clamp(36px,5vw,56px)]">Dúvidas comuns</h2>
        <div className="mt-8 border-b-2 border-ink">
          {FAQ.map(([q, a], i) => (
            <details key={q} name="faq" open={i === 0} className="faq group border-t-2 border-ink">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-lg font-semibold transition-colors hover:text-brand [&::-webkit-details-marker]:hidden">
                {q}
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

      <section className="wrap pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-[28px] bg-brand px-6 py-10 text-white sm:px-12 sm:py-14 lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:items-center lg:gap-10">
          <div>
            <h2 className="display max-w-[16ch] text-[clamp(34px,4.5vw,56px)]">A sua próxima foto de perfil está a uma selfie de distância</h2>
            <p className="mt-4 max-w-md text-white/85">Crie a conta, confirme o e-mail e ganhe 1 foto grátis no estilo que quiser. Gostou? Pacotes a partir de R$ 1,50 por foto.</p>
            <Link to={cta} className="btn mt-7 bg-white px-7 text-[17px] text-ink shadow-[0_6px_0_var(--color-brand-deep)] hover:bg-brand-soft">
              {user ? 'Nova foto' : 'Criar conta grátis'}
            </Link>
          </div>
          <div className="relative mt-10 hidden h-64 sm:block lg:mt-0" aria-hidden="true">
            <div className="print absolute top-6 left-0 w-36 -rotate-6"><img src={examplePhoto('joao', 'casual')} alt="" loading="lazy" /></div>
            <div className="print absolute top-0 left-28 z-10 w-40 rotate-2"><img src={examplePhoto('ana', 'linkedin')} alt="" loading="lazy" /></div>
            <div className="print absolute top-10 left-60 w-36 rotate-[7deg]"><img src={examplePhoto('joao', 'estudio')} alt="" loading="lazy" /></div>
          </div>
        </div>
      </section>
    </>
  )
}

function BoothStrip({ person }: { person: ExamplePerson }) {
  return (
    <div className="mt-6 grid grid-cols-3 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_40px_minmax(0,5.2fr)] lg:items-center">
      <figure className="relative lg:-rotate-3">
        <span className="absolute -top-3 left-3 z-10 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink">Selfie</span>
        <div className="print">
          <Swap person={person} src={exampleSelfie} alt="Selfie de celular usada como base" />
        </div>
      </figure>
      <svg viewBox="0 0 40 24" className="hidden w-10 text-white lg:block" aria-hidden="true">
        <path d="M2 12h32m-9-9 9 9-9 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="contents lg:col-span-1 lg:grid lg:grid-cols-5 lg:gap-0 lg:bg-white lg:p-2.5 lg:shadow-[0_18px_40px_-20px_rgb(3_30_50/0.6)]">
        {STYLE_ORDER.map((s, i) => (
          <figure key={s} className="relative lg:px-1">
            <div className="print lg:p-0 lg:shadow-none">
              <Swap person={person} src={(p) => examplePhoto(p, s)} alt={`Retrato estilo ${STYLE_INFO[s].name}`} delay={i * 90} />
            </div>
            <figcaption className="absolute bottom-2 left-2 rounded-full bg-ink/80 px-2.5 py-0.5 text-xs font-medium text-white lg:static lg:mt-2 lg:bg-transparent lg:px-0 lg:text-center lg:text-ink">
              {STYLE_INFO[s].name}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

// Both people's photos stay mounted and stacked in the same cell, so switching only fades between images
// that are already loaded: nothing is re-requested and no cell is ever left empty.
function Swap({ person, src, alt, delay = 0 }: { person: ExamplePerson; src: (p: ExamplePerson) => string; alt: string; delay?: number }) {
  return (
    <div className="grid">
      {PEOPLE.map(({ id }) => {
        const on = id === person
        return (
          <img
            key={id}
            src={src(id)}
            alt={on ? alt : ''}
            aria-hidden={!on}
            className={`[grid-area:1/1] transition-[opacity,filter] duration-700 ease-out ${on ? 'opacity-100' : 'opacity-0 blur-sm grayscale'}`}
            style={{ transitionDelay: on ? `${delay}ms` : '0ms' }}
          />
        )
      })}
    </div>
  )
}
