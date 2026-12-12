import { useEffect, type MouseEvent, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { logoUrl } from '../lib/examples'
import { COMPANY_CNPJ, CONTACT_EMAIL } from '../lib/legal'
import { useAuth } from '../lib/auth'
import { creditsLabel } from '../lib/format'
import { Bone } from './Skeletons'

const SECTIONS = [
  { id: 'como-funciona', label: 'Como funciona' },
  { id: 'exemplos', label: 'Exemplos' },
  { id: 'duvidas', label: 'Dúvidas' },
]

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-2.5" aria-label="Retratto, início">
      <img src={logoUrl} alt="" className="size-9 rounded-[10px] ring-2 ring-white/70" />
      <span className={`display text-[26px] ${light ? 'text-white' : 'text-ink'}`}>Retratto</span>
    </Link>
  )
}

// Scrolls to a home-page section, going back to the home page first when needed.
function SectionLink({ id, className, children }: { id: string; className?: string; children: ReactNode }) {
  const navigate = useNavigate()
  const { pathname } = useLocation()

  function go(e: MouseEvent) {
    e.preventDefault()
    const scroll = () => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
    if (pathname === '/') return scroll()
    navigate('/')
    setTimeout(scroll, 80)
  }

  return (
    <a href={`${import.meta.env.BASE_URL}#${id}`} onClick={go} className={className}>
      {children}
    </a>
  )
}

export function Layout({ children }: { children: ReactNode }) {
  const { user, loading, signOut } = useAuth()
  const { pathname } = useLocation()
  const onHome = pathname === '/'

  // A new page starts at the top (the router keeps the old scroll position otherwise).
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  // The sign-in page is a full-screen split layout of its own.
  if (pathname === '/entrar') return <main>{children}</main>

  return (
    <div className="flex min-h-screen flex-col">
      <header className={onHome ? 'bg-brand' : 'border-b border-line bg-white'}>
        <div className="wrap flex h-[72px] items-center justify-between gap-4">
          <Logo light={onHome} />
          <nav className="flex items-center gap-2 text-[15px] sm:gap-3">
            {onHome && !user && (
              <span className="mr-3 hidden items-center gap-6 text-white/90 md:flex">
                {SECTIONS.map((s) => (
                  <SectionLink key={s.id} id={s.id} className="hover:text-white">{s.label}</SectionLink>
                ))}
              </span>
            )}
            {loading ? (
              <>
                <Bone className={`h-10 w-28 rounded-full ${onHome ? 'opacity-25' : ''}`} />
                <Bone className={`size-10 rounded-full ${onHome ? 'opacity-25' : ''}`} />
              </>
            ) : user ? (
              <>
                <span className="mr-2 hidden items-center gap-1 md:flex">
                  <NavLink to="/estudio" light={onHome} active={pathname === '/estudio'}>Nova foto</NavLink>
                  <NavLink to="/fotos" light={onHome} active={pathname === '/fotos'}>Minhas fotos</NavLink>
                </span>
                <span
                  className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold whitespace-nowrap ${
                    onHome ? 'bg-white/15 text-white' : 'bg-brand-soft text-brand-deep'
                  }`}
                >
                  {creditsLabel(user.credits)}
                </span>
                <Link
                  to="/perfil"
                  aria-label="Meu perfil"
                  title="Meu perfil"
                  className={`grid size-10 shrink-0 place-items-center rounded-full text-base font-bold transition ${
                    onHome ? 'bg-white text-brand hover:bg-brand-soft' : 'bg-ink text-white hover:bg-brand-deep'
                  } ${pathname === '/perfil' ? 'ring-2 ring-brand ring-offset-2' : ''}`}
                >
                  {user.name.trim().charAt(0).toUpperCase()}
                </Link>
              </>
            ) : (
              <Link to="/entrar" className={`btn min-h-10 px-5 text-sm ${onHome ? 'bg-white text-ink hover:bg-brand-soft' : 'bg-ink text-white hover:bg-black'}`}>
                Entrar
              </Link>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line bg-[#f5f9fc]">
        <div className="wrap grid grid-cols-2 gap-x-6 gap-y-9 py-12 lg:grid-cols-[minmax(0,1.4fr)_repeat(3,minmax(0,1fr))]">
          <div className="col-span-2 lg:col-span-1">
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-muted">Fotos para LinkedIn, currículo, 3x4 e formatura a partir das suas selfies.</p>
          </div>
          <FooterCol title="Site">
            {SECTIONS.map((s) => (
              <SectionLink key={s.id} id={s.id} className="hover:text-brand">{s.label}</SectionLink>
            ))}
          </FooterCol>
          <FooterCol title="Sua conta">
            {user ? (
              <>
                <Link to="/estudio" className="hover:text-brand">Nova foto</Link>
                <Link to="/fotos" className="hover:text-brand">Minhas fotos</Link>
                <Link to="/perfil" className="hover:text-brand">Meu perfil</Link>
                <button onClick={signOut} className="text-left hover:text-brand">Sair</button>
              </>
            ) : loading ? (
              <>
                <Bone className="h-4 w-24" />
                <Bone className="h-4 w-16" />
              </>
            ) : (
              <>
                <Link to="/entrar" className="hover:text-brand">Criar conta grátis</Link>
                <Link to="/entrar" className="hover:text-brand">Entrar</Link>
              </>
            )}
          </FooterCol>
          {/* No heading: on wide screens the padding lines these links up with the other columns' links. */}
          <div className="col-span-2 flex flex-col gap-2 text-sm text-muted lg:col-span-1 lg:pt-8">
            <Link to="/privacidade" className="hover:text-brand">Política de privacidade</Link>
            <Link to="/termos" className="hover:text-brand">Termos de uso</Link>
          </div>
        </div>
        <div className="border-t border-line">
          <div className="wrap flex flex-col gap-1 py-5 text-xs text-muted sm:flex-row sm:justify-between">
            <span>© 2026 Retratto · CNPJ {COMPANY_CNPJ} · <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-brand">{CONTACT_EMAIL}</a></span>
            <span>As pessoas dos exemplos são fictícias, criadas por IA.</span>
          </div>
        </div>
      </footer>
    </div>
  )
}

function NavLink({ to, light, active, children }: { to: string; light: boolean; active: boolean; children: ReactNode }) {
  const tone = light
    ? active
      ? 'bg-white/15 text-white'
      : 'text-white/85 hover:bg-white/10 hover:text-white'
    : active
      ? 'bg-[#eaf2f8] text-ink'
      : 'text-muted hover:bg-[#f5f9fc] hover:text-ink'
  return (
    <Link to={to} aria-current={active ? 'page' : undefined} className={`inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold transition ${tone}`}>
      {children}
    </Link>
  )
}

function FooterCol({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <div className="mt-3 flex flex-col gap-2 text-sm text-muted">{children}</div>
    </div>
  )
}
