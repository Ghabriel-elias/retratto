import { useEffect, useRef, useState, type ReactNode } from 'react'
import { examplePhoto, exampleSelfie, PEOPLE, STYLE_ORDER, type ExamplePerson } from '../lib/examples'
import { useStyles } from '../lib/queries'
import { Eyebrow } from './Sections'
import { Bone } from './Skeletons'
import { DiceIcon, OccasionPicture, Pick } from './StylePicker'

// Feature rows: text on one side, a small picture of the product on the other, alternating sides.
// Only features the app really has today.
export function Features() {
  return (
    <section id="recursos" className="wrap scroll-mt-4 py-16 sm:py-24">
      <Eyebrow>Recursos</Eyebrow>
      <h2 className="display mt-3 max-w-[20ch] text-[clamp(36px,5vw,56px)]">Feito para dar certo de primeira</h2>

      <div className="mt-12 space-y-16 sm:space-y-24">
        <Row
          kicker="Velocidade"
          title="Da selfie ao retrato em segundos"
          text="Envie a selfie, escolha os estilos e veja cada foto sendo revelada na tela. Nada de agendar, se arrumar ou esperar a edição."
          points={['De 10 a 30 segundos por pedido', 'Até 3 fotos por pedido, cada uma usa 1 crédito', 'Até 3 selfies para a IA conhecer melhor o seu rosto']}
          picture={<Speed />}
        />
        <Row
          flip
          kicker="Do seu jeito"
          title="Você escolhe o fundo, a roupa e a expressão"
          text="Escolha a ocasião e ajuste cada foto. Quer mais de uma versão do mesmo estilo? É só tocar no +. Experimente ao lado: são as mesmas opções do estúdio."
          points={['15 ocasiões, do LinkedIn e da formatura à saúde, à advocacia e ao agro', '29 fundos e 28 roupas, com opções que combinam com cada ocasião', 'Sem ideia? O botão Aleatório monta uma combinação para você']}
          picture={<Customize />}
          interactive
        />
        <Row
          kicker="Semelhança"
          title="Parece você, não um avatar"
          text="A roupa, o fundo e a luz mudam. Os seus traços, o tom de pele, o cabelo e a barba continuam os seus."
          points={['Selfies de frente e com boa luz dão o melhor resultado', 'Se um estilo falhar, o crédito volta para você']}
          picture={<Likeness />}
          interactive
        />
        <Row
          flip
          kicker="No celular"
          title="Do celular para o perfil, sem passar pelo computador"
          text="O Retratto foi feito para a tela do celular: tire a selfie, gere as fotos e baixe direto na galeria."
          points={['Funciona no navegador, sem instalar aplicativo', 'Baixe em até 72 horas: depois disso as fotos são apagadas']}
          picture={<Phone />}
        />
        <Row
          kicker="Créditos"
          title="Créditos simples, sem pegadinha"
          text="Cada foto gerada usa 1 crédito. Ao confirmar o e-mail, você ganha 1 foto grátis para testar. Depois, é só comprar um pacote por Pix: os créditos entram na hora e não vencem."
          points={['5 fotos por R$ 10 ou 10 fotos por R$ 15', 'Estilo que falhou não é cobrado: o crédito volta']}
          picture={<Credits />}
        />
      </div>
    </section>
  )
}

function Row({
  kicker,
  title,
  text,
  points,
  picture,
  flip = false,
  interactive = false,
}: {
  kicker: string
  title: string
  text: string
  points: string[]
  picture: ReactNode
  flip?: boolean
  interactive?: boolean
}) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
      <div className={flip ? 'lg:order-last' : ''}>
        <p className="text-xs font-bold tracking-[0.16em] text-muted uppercase">{kicker}</p>
        <h3 className="display mt-2 max-w-[18ch] text-[clamp(28px,3.4vw,42px)]">{title}</h3>
        <p className="mt-4 max-w-lg text-muted">{text}</p>
        <ul className="mt-5 space-y-2.5">
          {points.map((p) => (
            <li key={p} className="flex items-start gap-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand text-[11px] font-bold text-white">✓</span>
              {p}
            </li>
          ))}
        </ul>
      </div>
      <div aria-hidden={interactive ? undefined : true} className="grid min-h-80 place-items-center rounded-[28px] bg-brand-soft p-5 sm:p-10">
        {picture}
      </div>
    </div>
  )
}

function Window({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="w-full max-w-md overflow-hidden rounded-2xl bg-white shadow-[0_24px_50px_-26px_rgb(3_30_50/0.5)] ring-1 ring-black/5">
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
        <span className="size-2 rounded-full bg-brand" />
        <span className="size-2 rounded-full bg-sun" />
        <span className="size-2 rounded-full bg-line" />
        <span className="ml-2 text-[11px] text-muted">{label}</span>
      </div>
      <div className="p-5">{children}</div>
    </div>
  )
}

// Counts 0..steps-1 forever, one step per `ms`, only while the element is on screen.
function useTicker(steps: number, ms: number) {
  const ref = useRef<HTMLDivElement>(null)
  const [tick, setTick] = useState(0)
  const [visible, setVisible] = useState(false)
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (still || !visible) return
    const t = setTimeout(() => setTick((n) => (n + 1) % steps), ms)
    return () => clearTimeout(t)
  }, [tick, visible, still, steps, ms])

  return { ref, tick: still ? steps - 1 : tick }
}

function Speed() {
  const { ref, tick } = useTicker(8, 650)
  const shots = STYLE_ORDER.slice(0, 3)
  const done = shots.filter((_, i) => tick > i + 1).length
  const finished = done === shots.length
  return (
    <div ref={ref} className="w-full max-w-md">
      <Window label="nova foto · gerando">
        <div className="flex items-center gap-4">
          <div className="print w-20 shrink-0 -rotate-3 p-1 pb-1.5">
            <img src={exampleSelfie('joao')} alt="" loading="lazy" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold">{finished ? 'Pronto! 3 fotos reveladas' : `Revelando ${done} de 3…`}</p>
            <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-line">
              <span className="block h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${(done / shots.length) * 100}%` }} />
            </span>
            <p className="mt-1.5 text-xs text-muted">{finished ? 'em 18 segundos' : 'só um instante'}</p>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-3 gap-2">
          {shots.map((s, i) => (
            <div key={s} className="print p-1 pb-1.5">
              {tick > i + 1 ? (
                <img src={examplePhoto('joao', s)} alt="" loading="lazy" className="develop" />
              ) : (
                <div className="aspect-[3/4] animate-pulse bg-gradient-to-b from-brand-soft to-brand/30" />
              )}
            </div>
          ))}
        </div>
      </Window>
    </div>
  )
}

const DEMO_OCCASIONS = ['linkedin', 'formatura', 'saude', 'advocacia', 'tecnologia', 'agro']

// The real order builder from the studio, fed by the real catalog, so the home page shows exactly what the app offers.
function Customize() {
  const { data: catalog } = useStyles()
  const [occasionId, setOccasionId] = useState('linkedin')
  const [choice, setChoice] = useState<{ background?: string; outfit?: string; expression?: string }>({})
  const [rolls, setRolls] = useState(0)
  const occasions = catalog?.occasions.filter((o) => DEMO_OCCASIONS.includes(o.id)) ?? []
  const o = occasions.find((x) => x.id === occasionId)

  if (!catalog || !o) {
    return (
      <Window label="nova foto · monte suas fotos">
        <div className="space-y-3">
          <Bone className="h-9 w-full" />
          <div className="flex gap-3">
            <Bone className="aspect-[3/4] w-24 rounded-lg" />
            <div className="flex-1 space-y-2">
              <Bone className="h-5 w-32" />
              <Bone className="h-4 w-44" />
            </div>
          </div>
          <Bone className="h-11 w-full" />
          <Bone className="h-11 w-full" />
          <Bone className="h-11 w-full" />
        </div>
      </Window>
    )
  }

  const background = choice.background ?? o.backgrounds[0]
  const outfit = choice.outfit ?? o.outfits[0]
  const expression = choice.expression ?? o.expressions[0]
  const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)]

  return (
    <Window label="nova foto · monte suas fotos">
      <div role="tablist" aria-label="Ocasiões" className="flex flex-wrap gap-1.5">
        {occasions.map((x) => (
          <button
            key={x.id}
            role="tab"
            aria-selected={x.id === o.id}
            onClick={() => {
              setOccasionId(x.id)
              setChoice({})
            }}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              x.id === o.id ? 'bg-brand text-white' : 'bg-[#f5f9fc] text-muted ring-1 ring-line hover:text-ink'
            }`}
          >
            {x.name}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-xl bg-[#f5f9fc] p-3 ring-1 ring-line">
        <div className="flex items-start gap-3">
          <div className="w-20 shrink-0">
            <OccasionPicture id={o.id} />
          </div>
          <div className="min-w-0 flex-1">
            <b className="block truncate">{o.name}</b>
            <p className="text-xs text-muted">{o.description}</p>
            <button
              onClick={() => {
                setChoice({ background: pick(o.backgrounds), outfit: pick(o.outfits), expression: pick(o.expressions) })
                setRolls((n) => n + 1)
              }}
              title="Sortear fundo, roupa e expressão"
              className="mt-2.5 flex min-h-9 items-center gap-2 rounded-full bg-brand px-3.5 text-sm font-semibold text-white shadow-[0_6px_14px_-8px_rgb(3_30_50/0.7)] transition hover:bg-brand-deep active:translate-y-px"
            >
              <DiceIcon rolls={rolls} />
              Aleatório
            </button>
          </div>
        </div>
        <div className="mt-3 grid gap-2">
          <Pick label="Fundo" value={background} options={o.backgrounds} names={catalog.backgrounds} onChange={(v) => setChoice((c) => ({ ...c, background: v }))} />
          <Pick label="Roupa" value={outfit} options={o.outfits} names={catalog.outfits} onChange={(v) => setChoice((c) => ({ ...c, outfit: v }))} />
          <Pick label="Expressão" value={expression} options={o.expressions} names={catalog.expressions} onChange={(v) => setChoice((c) => ({ ...c, expression: v }))} />
        </div>
      </div>
      <p className="mt-3 text-xs text-muted">
        A foto é um exemplo da ocasião. No estúdio, a IA gera a sua com as escolhas acima.
      </p>
    </Window>
  )
}

function Likeness() {
  const [person, setPerson] = useState<ExamplePerson>('ana')
  return (
    <div className="w-full max-w-md">
      <div className="flex items-center justify-center gap-3 sm:gap-5">
        <figure className="relative w-[42%] -rotate-3">
          <span className="absolute -top-3 left-3 z-10 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink">Selfie</span>
          <div className="print">
            <img key={person} src={exampleSelfie(person)} alt="" className="develop" />
          </div>
        </figure>
        <svg viewBox="0 0 40 24" className="w-8 shrink-0 text-brand" aria-hidden="true">
          <path d="M2 12h32m-9-9 9 9-9 9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <figure className="relative w-[48%] rotate-2">
          <span className="absolute -top-3 left-3 z-10 rounded-full bg-brand px-3 py-1 text-xs font-bold text-white">Retratto</span>
          <div className="print">
            <img key={person} src={examplePhoto(person, 'linkedin')} alt="" className="develop" />
          </div>
        </figure>
      </div>
      <div className="mt-6 flex justify-center gap-2">
        {PEOPLE.map((p) => (
          <button
            key={p.id}
            onClick={() => setPerson(p.id)}
            aria-pressed={person === p.id}
            className={`min-h-9 rounded-full px-4 text-sm font-semibold transition ${person === p.id ? 'bg-brand text-white' : 'bg-white text-ink ring-1 ring-line hover:ring-brand'}`}
          >
            {p.name}
          </button>
        ))}
      </div>
    </div>
  )
}

function Phone() {
  return (
    <div className="w-60 rounded-[38px] bg-ink p-2.5 shadow-[0_30px_60px_-28px_rgb(3_30_50/0.7)]">
      <div className="overflow-hidden rounded-[30px] bg-[#f5f9fc]">
        <div className="mx-auto mt-2 h-4 w-20 rounded-full bg-ink" />
        <div className="flex items-center justify-between px-4 pt-3">
          <p className="display text-xl">Minhas fotos</p>
          <span className="rounded-full bg-brand px-2.5 py-0.5 text-[11px] font-semibold text-white">Nova foto</span>
        </div>
        <p className="px-4 text-[11px] text-muted">Disponíveis por 72 h</p>
        <div className="grid grid-cols-2 gap-2.5 p-4 pt-2">
          {(['linkedin', 'formatura', '3x4'] as const).map((s) => (
            <div key={s}>
              <div className="print p-1 pb-1.5">
                <img src={examplePhoto('ana', s)} alt="" loading="lazy" />
              </div>
              <div className="mt-1 flex justify-center">
                <span className="rounded-full bg-brand px-2.5 py-0.5 text-[10px] font-semibold text-white">Baixar</span>
              </div>
            </div>
          ))}
          <div className="grid aspect-[3/4] place-items-center rounded-lg border-2 border-dashed border-brand/35 text-center text-[11px] font-medium text-brand">
            <span>
              <span className="block text-lg leading-none">+</span>
              Gerar mais
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

const LEDGER: [string, string, number][] = [
  ['Boas-vindas', 'E-mail confirmado', 1],
  ['Pacote de 10 fotos', 'Pago com Pix', 10],
  ['LinkedIn, Formatura e 3x4', '3 fotos geradas', -3],
  ['Formatura', 'Estilo falhou, crédito devolvido', 1],
]

function Credits() {
  return (
    <Window label="exemplo · seus créditos">
      <div className="flex items-end justify-between">
        <div>
          <p className="text-xs text-muted">Saldo</p>
          <p className="display text-5xl text-brand">9</p>
        </div>
        <span className="text-sm text-muted">créditos restantes</span>
      </div>
      <ul className="mt-4 divide-y divide-line border-t border-line">
        {LEDGER.map(([title, sub, n]) => (
          <li key={title} className="flex items-center justify-between gap-3 py-3">
            <span>
              <b className="block text-sm">{title}</b>
              <span className="text-xs text-muted">{sub}</span>
            </span>
            <span className={`text-sm font-bold ${n > 0 ? 'text-brand' : 'text-ink'}`}>{n > 0 ? `+${n}` : n}</span>
          </li>
        ))}
      </ul>
    </Window>
  )
}
