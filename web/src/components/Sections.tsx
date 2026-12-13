import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { examplePhoto, type ExamplePerson } from '../lib/examples'

export function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <p className={`text-xs font-bold tracking-[0.16em] uppercase ${light ? 'text-white/80' : 'text-brand'}`}>{children}</p>
}

// The same person, a different portrait style wherever people will see it: profile, CV, company site, chat.
// The collage switches between the two example people every few seconds while it is on screen.
type Persona = {
  id: ExamplePerson
  name: string
  role: string
  company: string
  city: string
  site: string
  bio: string
  jobs: { role: string; place: string; when: string; items: string[] }[]
  school: [string, string]
}

const PERSONAS: Persona[] = [
  {
    id: 'ana',
    name: 'Ana Ribeiro',
    role: 'Gerente de produto',
    company: 'Vila Digital',
    city: 'São Paulo, SP',
    site: 'viladigital.com.br/equipe',
    bio: 'Cuida do nosso app de agendamento. Antes, fazia testes de preço na Rota Pagamentos.',
    jobs: [
      { role: 'Gerente de produto', place: 'Vila Digital', when: '2023 – hoje', items: ['Cuida do app de agendamento', 'Lidera três times de engenharia'] },
      { role: 'Analista de produto', place: 'Rota Pagamentos', when: '2019 – 2023', items: ['Testes de preço no app'] },
    ],
    school: ['Administração', '2018'],
  },
  {
    id: 'joao',
    name: 'João Lima',
    role: 'Engenheiro de software',
    company: 'Rota Pagamentos',
    city: 'Belo Horizonte, MG',
    site: 'rotapagamentos.com.br/equipe',
    bio: 'Cuida do nosso app de pagamentos. Antes, construiu o site de agendamento da Vila Digital.',
    jobs: [
      { role: 'Engenheiro de software', place: 'Rota Pagamentos', when: '2022 – hoje', items: ['Cuida do app de pagamentos', 'Acompanha dois devs júnior'] },
      { role: 'Desenvolvedor', place: 'Vila Digital', when: '2019 – 2022', items: ['Site de agendamento'] },
    ],
    school: ['Ciência da Computação', '2019'],
  },
]

const SWITCH_MS = 5000

export function Everywhere() {
  const box = useRef<HTMLDivElement>(null)
  const [index, setIndex] = useState(0)
  const [visible, setVisible] = useState(false)
  const [still] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  const p = PERSONAS[index]

  useEffect(() => {
    const el = box.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { threshold: 0.3 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Load the other person's photos up front, so the swap never shows half-loaded images.
  useEffect(() => {
    for (const q of PERSONAS) for (const style of ['linkedin', '3x4', 'estudio', 'casual']) new Image().src = examplePhoto(q.id, style)
  }, [])

  // Restarts whenever the person changes, so a click on a name also gets the full 5 seconds.
  useEffect(() => {
    if (still || !visible) return
    const t = setTimeout(() => setIndex((i) => (i + 1) % PERSONAS.length), SWITCH_MS)
    return () => clearTimeout(t)
  }, [index, visible, still])

  return (
    <section id="exemplos" className="scroll-mt-4 bg-[#f5f9fc] py-16 sm:py-24">
      <div className="wrap">
        <Eyebrow>Primeira impressão</Eyebrow>
        <h2 className="display mt-3 max-w-[20ch] text-[clamp(36px,5vw,56px)]">Uma foto nova para todo lugar</h2>
        <p className="mt-4 max-w-xl text-muted">
          Recrutadores, clientes e colegas conhecem você pela foto antes de qualquer conversa. Cada estilo serve para um lugar.
        </p>

        <div ref={box} className="relative mt-10 rounded-[28px] bg-brand-soft px-5 py-8 sm:px-10 sm:py-12 lg:px-14 lg:pt-20 lg:pb-20">
          {/* Both people stay mounted, stacked in one cell: switching cross-dissolves card by card instead of
              unmounting one collage and fading the other in from nothing. */}
          <div aria-hidden="true" className="grid">
            {PERSONAS.map((q) => {
              const on = q.id === p.id
              // The incoming person sits on top and fades in card by card, left to right. The outgoing card under
              // it stays put until it is covered, then goes, so the collage never thins out mid-way.
              const fade = (i: number) => {
                const delay = i * 70
                return {
                  opacity: on ? 1 : 0,
                  transition: on ? `opacity 450ms ease-out ${delay}ms` : `opacity 200ms ease-out ${delay + 400}ms`,
                }
              }
              return (
                <div key={q.id} className={`[grid-area:1/1] ${on ? 'z-10' : 'pointer-events-none'}`}>
                  <Toast p={q} style={fade(3)} className="mb-6 lg:absolute lg:top-6 lg:right-10 lg:z-20 lg:mb-0" />
                  <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.15fr)] lg:items-start lg:gap-0">
                    <Profile p={q} style={fade(0)} />
                    <Resume p={q} style={fade(1)} />
                    <TeamPage p={q} style={fade(2)} />
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-8 flex items-center justify-center gap-2 lg:absolute lg:bottom-6 lg:left-1/2 lg:mt-0 lg:-translate-x-1/2">
            {PERSONAS.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setIndex(i)}
                aria-pressed={i === index}
                className={`min-h-9 rounded-full px-4 text-sm font-semibold transition ${
                  i === index ? 'bg-white text-ink shadow-sm' : 'text-muted hover:bg-white/60 hover:text-ink'
                }`}
              >
                Ver {q.name.split(' ')[0]}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const card = 'bg-white shadow-[0_24px_50px_-26px_rgb(3_30_50/0.45)] ring-1 ring-black/5'

function Tag({ children }: { children: ReactNode }) {
  return <span className="absolute -top-3 left-5 z-10 rounded-full bg-sun px-3 py-1 text-xs font-bold text-ink">{children}</span>
}

type Faded = { p: Persona; style?: CSSProperties }

function Profile({ p, style }: Faded) {
  return (
    <div style={style} className={`relative rounded-2xl ${card} lg:-mr-5 lg:mt-10 lg:-rotate-2`}>
      <Tag>LinkedIn</Tag>
      <div className="h-20 rounded-t-2xl bg-gradient-to-r from-brand to-[#38bdf8]" />
      <div className="px-6 pb-6">
        <img src={examplePhoto(p.id, 'linkedin')} alt="" className="-mt-14 size-28 rounded-full object-cover object-top ring-4 ring-white" />
        <p className="mt-3 text-xl font-semibold">{p.name}</p>
        <p className="text-muted">
          {p.role} na {p.company}
        </p>
        <p className="mt-2 text-sm text-muted">
          {p.city} · <b className="text-brand">500+ conexões</b>
        </p>
        <div className="mt-4 flex gap-2">
          <span className="rounded-full bg-brand px-4 py-1.5 text-sm font-semibold text-white">Conectar</span>
          <span className="rounded-full px-4 py-1.5 text-sm font-semibold text-brand ring-1 ring-brand">Mensagem</span>
        </div>
      </div>
    </div>
  )
}

function Resume({ p, style }: Faded) {
  return (
    <div style={style} className={`relative rounded-md p-6 ${card} lg:z-10 lg:rotate-1`}>
      <Tag>Foto 3x4</Tag>
      <div className="flex items-center gap-4">
        <img src={examplePhoto(p.id, '3x4')} alt="" className="aspect-[3/4] w-20 object-cover" />
        <div>
          <p className="display text-[28px]">{p.name}</p>
          <p className="font-medium">{p.role}</p>
          <p className="text-sm text-muted">{p.city}</p>
        </div>
      </div>
      <div className="mt-5 border-t-2 border-ink pt-4 text-sm">
        <p className="text-[11px] font-bold tracking-[0.14em] text-brand uppercase">Experiência</p>
        {p.jobs.map((j) => (
          <Job key={j.role} {...j} />
        ))}
        <p className="mt-4 text-[11px] font-bold tracking-[0.14em] text-brand uppercase">Formação</p>
        <p className="mt-1 flex justify-between gap-2 font-semibold">
          {p.school[0]} <span className="font-normal text-muted">{p.school[1]}</span>
        </p>
      </div>
    </div>
  )
}

function Job({ role, place, when, items }: { role: string; place: string; when: string; items: string[] }) {
  return (
    <div className="mt-2">
      <p className="flex justify-between gap-2 font-semibold">
        {role} <span className="shrink-0 font-normal text-muted">{when}</span>
      </p>
      <p className="text-muted">{place}</p>
      <ul className="mt-1 list-disc pl-4 text-[13px] text-muted">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  )
}

function TeamPage({ p, style }: Faded) {
  return (
    <div style={style} className="relative md:col-span-2 lg:col-span-1 lg:-ml-5 lg:mt-6 lg:rotate-2">
      <Tag>Estúdio</Tag>
      <div className={`overflow-hidden rounded-xl ${card}`}>
        <div className="flex items-center gap-1.5 border-b border-line bg-[#f5f9fc] px-3 py-2 lg:pl-8">
          <span className="size-2 rounded-full bg-line" />
          <span className="size-2 rounded-full bg-line" />
          <span className="size-2 rounded-full bg-line" />
          <span className="ml-2 truncate rounded-full bg-white px-3 py-0.5 text-[11px] text-muted ring-1 ring-line">{p.site}</span>
        </div>
        <div className="flex items-center justify-between px-5 pt-4 text-sm lg:pl-9">
          <b>{p.company}</b>
          <span className="flex gap-3 text-muted">
            Sobre <b className="text-ink">Equipe</b>
          </span>
        </div>
        <div className="flex gap-5 p-5 max-sm:flex-col lg:pl-9">
          <img src={examplePhoto(p.id, 'estudio')} alt="" className="aspect-[3/4] w-32 shrink-0 rounded-lg object-cover" />
          <div>
            <p className="text-[11px] font-bold tracking-[0.14em] text-brand uppercase">Nossa equipe</p>
            <p className="display mt-1 text-[28px]">{p.name}</p>
            <p className="font-medium">{p.role}</p>
            <p className="mt-2 text-sm text-muted">{p.bio}</p>
          </div>
        </div>
      </div>
    </div>
  )
}

function Toast({ p, style, className }: Faded & { className: string }) {
  return (
    <div
      style={style}
      className={`flex w-fit items-center gap-3 rounded-full bg-white py-2 pr-5 pl-2 shadow-[0_16px_30px_-18px_rgb(3_30_50/0.5)] ring-1 ring-black/5 ${className}`}
    >
      <span className="relative">
        <img src={examplePhoto(p.id, 'casual')} alt="" className="size-11 rounded-full object-cover object-top" />
        <span className="absolute -right-0.5 -bottom-0.5 grid size-4 place-items-center rounded-full bg-brand text-[9px] font-bold text-white ring-2 ring-white">
          ✓
        </span>
      </span>
      <span className="leading-tight">
        <b className="block text-sm">Nova foto de perfil</b>
        <span className="text-xs text-muted">{p.name} · agora</span>
      </span>
    </div>
  )
}

const COMPARE = [
  ['Tempo', 'Agendar, ir até lá e esperar a edição', 'Segundos'],
  ['Onde', 'No estúdio, na hora marcada', 'Do celular, de onde você estiver'],
  ['Estilos', 'Uma roupa, um fundo', '15 ocasiões, com fundo, roupa e expressão à sua escolha'],
  ['Não gostou?', 'Marcar outra sessão', 'Gerar de novo na hora'],
]

export function Compare() {
  return (
    <section className="bg-[#f5f9fc] py-16 sm:py-24">
      <div className="wrap">
        <Eyebrow>Comparação</Eyebrow>
        <h2 className="display mt-3 max-w-[20ch] text-[clamp(36px,5vw,56px)]">Retratto ou estúdio de fotografia?</h2>
        <div className="mt-10 overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          <div className="grid grid-cols-[minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1fr)] text-sm sm:text-base">
            <span className="border-b border-line p-4 sm:px-6" />
            <span className="border-b border-line p-4 font-semibold text-muted sm:px-6">Estúdio</span>
            <span className="border-b border-brand bg-brand p-4 font-semibold text-white sm:px-6">Retratto</span>
            {COMPARE.map(([k, studio, us], i) => {
              const last = i === COMPARE.length - 1 ? '' : 'border-b border-line'
              return (
                <div key={k} className="contents">
                  <span className={`p-4 font-semibold sm:px-6 ${last}`}>{k}</span>
                  <span className={`p-4 text-muted sm:px-6 ${last}`}>{studio}</span>
                  <span className={`bg-[#f2f8fc] p-4 font-medium sm:px-6 ${last}`}>{us}</span>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}

const ICONS: Record<string, ReactNode> = {
  camera: (
    <>
      <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  ban: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m5.6 5.6 12.8 12.8" />
    </>
  ),
  refresh: <path d="M4 12a8 8 0 0 1 14-5.3M20 4v5h-5M20 12a8 8 0 0 1-14 5.3M4 20v-5h5" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  lock: (
    <>
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </>
  ),
}

const PROMISES = [
  ['camera', 'Selfies não ficam guardadas', 'Usamos só para gerar as fotos e descartamos em seguida.'],
  ['clock', 'Fotos apagadas em 72 h', 'Baixe as que gostar. O resto é apagado sozinho.'],
  ['ban', 'Sua foto não treina IA', 'Não usamos suas selfies nem suas fotos para treinar nenhuma inteligência artificial.'],
  ['refresh', 'Crédito de volta se falhar', 'Se um estilo não sair, o crédito volta para a sua conta.'],
  ['trash', 'Exclua quando quiser', 'A conta e todas as fotos somem na hora, direto no menu da sua conta.'],
  ['lock', 'Conexão protegida', 'Tudo passa por HTTPS e cada pessoa só vê as próprias fotos.'],
]

export function Trust() {
  return (
    <section className="bg-brand-soft py-16 sm:py-24">
      <div className="wrap">
        <Eyebrow>Privacidade</Eyebrow>
        <h2 className="display mt-3 max-w-[20ch] text-[clamp(36px,5vw,56px)]">Seu rosto, do seu jeito</h2>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {PROMISES.map(([icon, title, text]) => (
            <div key={title} className="rounded-2xl bg-white p-6 ring-1 ring-line">
              <span className="grid size-11 place-items-center rounded-full bg-brand-soft text-brand">
                <svg
                  viewBox="0 0 24 24"
                  className="size-5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  {ICONS[icon]}
                </svg>
              </span>
              <h3 className="mt-4 text-lg font-semibold">{title}</h3>
              <p className="mt-1 text-muted">{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
