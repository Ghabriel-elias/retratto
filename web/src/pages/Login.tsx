import { useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Layout'
import { MinLength, PasswordField, PasswordMatch } from '../components/PasswordField'
import { ResetPassword } from '../components/ResetPassword'
import { Spinner } from '../components/Spinner'
import { api, GOOGLE_CLIENT_ID } from '../lib/api'
import { useAuth } from '../lib/auth'
import { examplePhoto, exampleSelfie, OCCASION_NAMES, type ExamplePerson } from '../lib/examples'

type GoogleId = {
  initialize: (o: { client_id: string; callback: (r: { credential: string }) => void }) => void
  renderButton: (el: HTMLElement, o: Record<string, unknown>) => void
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } }
  }
}

export function Login() {
  const { user, signIn } = useAuth()
  const navigate = useNavigate()
  // Links can open straight on "Entrar" (/entrar?modo=entrar); otherwise it starts on "Criar conta".
  const [mode, setMode] = useState<'entrar' | 'criar'>(() => (new URLSearchParams(location.search).get('modo') === 'entrar' ? 'entrar' : 'criar'))
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  // Creating an account takes two short steps: name and e-mail first, then the password.
  const [step, setStep] = useState<1 | 2>(1)
  // "Esqueci minha senha" takes over the form column; the tabs stay mounted underneath (Google's button lives there).
  const [resetting, setResetting] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const googleRef = useRef<HTMLDivElement>(null)
  // "Entrar" has one field less. The box keeps the height of "Criar conta" so the tabs and title don't jump when switching.
  const boxRef = useRef<HTMLDivElement>(null)
  const [boxHeight, setBoxHeight] = useState<number>()

  useLayoutEffect(() => {
    if (mode === 'criar' && boxRef.current) setBoxHeight(boxRef.current.offsetHeight)
  }, [mode])

  useEffect(() => {
    api.wake()
    const clientId = GOOGLE_CLIENT_ID
    if (!clientId || !googleRef.current) return
    const el = googleRef.current
    const render = () => {
      window.google!.accounts.id.initialize({
        client_id: clientId,
        callback: async ({ credential }) => {
          setError('')
          try {
            const r = await api.google(credential)
            signIn(r.token, r.user)
            navigate('/estudio')
          } catch (e) {
            setError((e as Error).message)
          }
        },
      })
      window.google!.accounts.id.renderButton(el, {
        theme: 'outline',
        size: 'large',
        width: Math.min(400, el.offsetWidth),
        shape: 'pill',
        text: 'continue_with',
        locale: 'pt-BR',
      })
    }
    if (window.google) return render()
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.onload = render
    document.head.appendChild(script)
  }, [signIn, navigate])

  useEffect(() => {
    if (step === 2) document.getElementById('password')?.focus()
  }, [step])

  if (user) return <Navigate to="/estudio" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError('')
    if (mode === 'criar' && step === 1) return setStep(2)
    if (mode === 'criar' && password !== confirm) return setError('As senhas não são iguais.')
    setBusy(true)
    try {
      const r = mode === 'criar' ? await api.register(name, email, password) : await api.login(email, password)
      signIn(r.token, r.user)
      navigate('/estudio')
    } catch (err) {
      const message = (err as Error).message
      // A problem with the name or the e-mail (already registered, for example) is fixed on the first step.
      if (mode === 'criar' && /e-mail|nome/i.test(message)) setStep(1)
      setError(message)
    } finally {
      setBusy(false)
    }
  }

  const creating = mode === 'criar'
  const passwordStep = creating && step === 2

  return (
    <div className="grid min-h-dvh lg:h-dvh lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:overflow-hidden">
      <Booth />

      {/* On a computer the whole screen fits the window; only a very small window scrolls this column. */}
      <div className="relative flex flex-col px-5 py-6 sm:px-10 lg:overflow-y-auto short:py-4 tiny:py-3">
        {/* Phones have no side panel, so the logo (a link home) sits on top. */}
        <div className="lg:hidden">
          <Logo />
        </div>

        <div className="flex flex-1 items-start justify-center pt-2 sm:items-center sm:pt-0">
          <div ref={boxRef} className="w-full max-w-sm" style={{ minHeight: mode === 'entrar' ? boxHeight : undefined }}>
            {resetting && (
              <ResetPassword
                initialEmail={email}
                onBack={() => setResetting(false)}
                onDone={(token, u) => {
                  signIn(token, u)
                  navigate('/estudio')
                }}
              />
            )}
            <div className={resetting ? 'hidden' : undefined}>
              <MiniBooth />
              <div className="h-7 lg:hidden short:h-5 tiny:h-3" />
              <div className="relative grid grid-cols-2 rounded-full bg-[#eaf2f8] p-1 text-sm font-semibold" role="tablist">
                <span
                  aria-hidden
                  className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-full bg-white shadow-sm transition-transform duration-300 ease-[cubic-bezier(0.3,0.9,0.3,1)]"
                  style={{
                    transform: mode === 'entrar' ? 'translateX(100%)' : 'none',
                  }}
                />
                {(['criar', 'entrar'] as const).map((m) => (
                  <button
                    key={m}
                    role="tab"
                    aria-selected={mode === m}
                    onClick={() => {
                      setMode(m)
                      setError('')
                    }}
                    className={`relative rounded-full py-2.5 tiny:py-2 transition-colors duration-300 ${mode === m ? 'text-ink' : 'text-muted hover:text-ink'}`}
                  >
                    {m === 'criar' ? 'Criar conta' : 'Entrar'}
                  </button>
                ))}
              </div>

              <div key={`${mode}-${passwordStep}`} className="rise">
                <h1 className="display mt-8 text-[44px] short:mt-5 short:text-[36px] tiny:mt-3 tiny:text-[30px]">
                  {passwordStep ? 'Crie sua senha' : creating ? 'Comece grátis' : 'Bom te ver de novo'}
                </h1>
                {passwordStep ? (
                  <p className="mt-1 text-muted short:text-sm">
                    Para <b className="font-semibold text-ink [overflow-wrap:anywhere]">{email}</b>{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setStep(1)
                        setError('')
                      }}
                      className="font-bold text-brand hover:underline"
                    >
                      Alterar
                    </button>
                  </p>
                ) : (
                  <p className="mt-1 text-muted short:text-sm tiny:hidden">
                    {creating ? 'Leva 20 segundos. Confirme o e-mail e ganhe 1 foto grátis.' : 'Entre para ver suas fotos e criar novas.'}
                  </p>
                )}
              </div>

              {/* Outside the keyed blocks: Google draws its button into this div once, so it must survive the tab switch. */}
              {GOOGLE_CLIENT_ID && (
                <div className={passwordStep ? 'hidden' : undefined}>
                  <div ref={googleRef} className="mt-7 flex min-h-11 justify-center short:mt-5 tiny:mt-3" />
                  <div className="my-6 flex items-center gap-3 text-sm text-muted short:my-4 tiny:my-2.5">
                    <span className="h-px flex-1 bg-line" /> ou com e-mail <span className="h-px flex-1 bg-line" />
                  </div>
                </div>
              )}

              <div key={`form-${mode}-${passwordStep}`} className="rise">
                <form
                  onSubmit={submit}
                  className={`space-y-4 short:space-y-3 tiny:space-y-2 ${GOOGLE_CLIENT_ID && !passwordStep ? '' : 'mt-7 short:mt-5 tiny:mt-3'}`}
                >
                  {creating && !passwordStep && (
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium tiny:mb-1">Nome</span>
                      <input
                        id="name"
                        className="field tiny:min-h-[42px]"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        required
                        maxLength={100}
                        autoComplete="name"
                      />
                    </label>
                  )}
                  {!passwordStep && (
                    <label className="block">
                      <span className="mb-1.5 block text-sm font-medium tiny:mb-1">E-mail</span>
                      <input
                        id="email"
                        className="field tiny:min-h-[42px]"
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        autoComplete="email"
                      />
                    </label>
                  )}
                  {(!creating || passwordStep) && (
                    <div>
                      <label htmlFor="password" className="mb-1.5 flex justify-between text-sm font-medium tiny:mb-1">
                        Senha
                        {creating ? (
                          <MinLength value={password} />
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setError('')
                              setResetting(true)
                            }}
                            className="font-bold text-brand hover:underline"
                          >
                            Esqueci minha senha
                          </button>
                        )}
                      </label>
                      <PasswordField id="password" value={password} onChange={setPassword} isNew={creating} className="tiny:min-h-[42px]" />
                    </div>
                  )}
                  {passwordStep && (
                    <div>
                      <label htmlFor="password-confirm" className="mb-1.5 block text-sm font-medium tiny:mb-1">
                        Confirme a senha
                      </label>
                      <PasswordField
                        id="password-confirm"
                        value={confirm}
                        onChange={(v) => {
                          setConfirm(v)
                          setError('')
                        }}
                        isNew
                        tone={confirm ? (confirm === password ? 'ok' : 'bad') : undefined}
                        className="tiny:min-h-[42px]"
                      />
                      <PasswordMatch password={password} confirm={confirm} />
                    </div>
                  )}
                  {error && <p className="rounded-xl bg-brand-soft px-4 py-3 text-sm font-medium text-brand-deep">{error}</p>}
                  <button disabled={busy} className="btn w-full bg-brand text-white hover:bg-brand-deep disabled:opacity-60 tiny:min-h-11">
                    {busy ? (
                      <Spinner label={creating ? 'Criando a conta' : 'Entrando'} />
                    ) : !creating ? (
                      'Entrar'
                    ) : passwordStep ? (
                      'Criar conta grátis'
                    ) : (
                      'Continuar'
                    )}
                  </button>
                </form>

                {creating && (
                  <p className="mt-4 text-center text-xs text-muted short:mt-3 tiny:mt-2">
                    Ao criar a conta, você concorda com os{' '}
                    <Link to="/termos" className="font-bold text-brand hover:underline">
                      termos de uso
                    </Link>{' '}
                    e a{' '}
                    <Link to="/privacidade" className="font-bold text-brand hover:underline">
                      política de privacidade
                    </Link>
                    .
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

// The same person goes through several occasions before the other one takes over, so it reads as "one selfie, many photos".
const SHOTS: [ExamplePerson, string][] = [
  ['ana', 'linkedin'],
  ['ana', 'gastronomia'],
  ['ana', 'formatura'],
  ['joao', 'agro'],
  ['joao', 'saude'],
  ['joao', 'tecnologia'],
  ['ana', 'beleza'],
  ['ana', 'educacao'],
  ['ana', 'imoveis'],
  ['joao', 'advocacia'],
  ['joao', 'palestra'],
  ['joao', 'fitness'],
  ['ana', '3x4'],
  ['ana', 'casual'],
  ['joao', 'estudio'],
]

// Where a print sits by age: the newest in front, the two before it fanned out behind, the oldest fading away.
const SPOTS = [
  { transform: 'translate(0, 0) rotate(2deg)', opacity: 1, zIndex: 30 },
  { transform: 'translate(-78px, 14px) rotate(-7deg)', opacity: 1, zIndex: 20 },
  { transform: 'translate(46px, 30px) rotate(9deg)', opacity: 1, zIndex: 10 },
  { transform: 'translate(46px, 30px) rotate(9deg)', opacity: 0, zIndex: 0 },
]

const shot = (k: number) => SHOTS[((k % SHOTS.length) + SHOTS.length) % SHOTS.length]

// Counts up every few seconds; each step deals the next print.
function useShot() {
  const [n, setN] = useState(0)
  useEffect(() => {
    for (const [who, style] of SHOTS) new Image().src = examplePhoto(who, style)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setN((v) => v + 1), 2600)
    return () => clearInterval(id)
  }, [])
  return n
}

function PrintStack({ n }: { n: number }) {
  return (
    <div className="relative w-[230px]">
      {[n - 3, n - 2, n - 1, n]
        .filter((k) => k >= 0)
        .map((k) => {
          const [p, s] = shot(k)
          return (
            <div key={k} className="absolute inset-x-0 top-0 transition-[transform,opacity] duration-700 ease-out" style={SPOTS[n - k]}>
              <div className={`print ${k === n ? 'deal' : ''}`}>
                <img src={examplePhoto(p, s)} alt="" className={k === n ? 'develop' : ''} style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          )
        })}
    </div>
  )
}

// Phones get a small banner with the same stack instead of the side panel.
function MiniBooth() {
  const n = useShot()
  return (
    <div className="mt-5 flex h-[176px] items-center gap-2 overflow-hidden rounded-3xl bg-brand py-4 pl-5 text-white lg:hidden [@media(max-height:1000px)]:hidden">
      <div className="flex-1">
        <p className="display text-[30px]">Sua primeira foto é grátis</p>
        <p key={n} className="rise mt-2 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-ink">
          <span className="text-brand">✓</span> {OCCASION_NAMES[shot(n)[1]]}
        </p>
      </div>
      <div className="relative h-full w-[130px] shrink-0">
        <div className="absolute top-1 left-5 origin-top-left scale-[0.4]">
          <PrintStack n={n} />
        </div>
      </div>
    </div>
  )
}

// The left side: a phone with a selfie that flashes and deals a new finished print every few seconds.
function Booth() {
  const n = useShot()
  const [who, style] = shot(n)

  return (
    <aside className="relative hidden h-dvh flex-col overflow-hidden bg-brand text-white lg:flex">
      <div className="px-12 pt-8 short:pt-6 tiny:pt-5">
        <Logo light />
        <h2 className="display mt-14 max-w-[13ch] text-[60px] short:mt-8 short:text-[44px] tiny:mt-5 tiny:text-[36px]">Sua primeira foto é grátis</h2>
        <p className="mt-4 max-w-sm text-lg text-white/85 short:mt-3 short:text-base tiny:hidden">
          Escolha o estilo que quiser entre 15 ocasiões e veja o resultado com a sua cara.
        </p>
      </div>

      {/* The scene keeps its size and is scaled to whatever height is left, so it never pushes the page into a scroll. */}
      <div className="grid min-h-0 flex-1 place-items-center">
        <div className="relative h-[420px] w-full max-w-[460px] short:scale-[0.72] tiny:scale-[0.58]">
          <div className="absolute top-2 right-6">
            <PrintStack n={n} />
          </div>

          <div
            key={`label-${n}`}
            className="rise absolute right-10 bottom-0 z-40 flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm font-semibold text-ink shadow-lg"
            style={{ animationDelay: '0.5s' }}
          >
            <span className="grid size-5 place-items-center rounded-full bg-brand text-[11px] text-white">✓</span>
            {OCCASION_NAMES[style]}
          </div>

          <div className="absolute bottom-10 left-6 z-40 w-[132px] -rotate-[8deg] rounded-[26px] bg-ink p-1.5 shadow-2xl">
            <div className="relative aspect-[9/17] overflow-hidden rounded-[21px] bg-black">
              <img key={who} src={exampleSelfie(who)} alt="" className="rise size-full object-cover" />
              <span className="absolute top-1.5 left-1/2 h-1.5 w-10 -translate-x-1/2 rounded-full bg-black/70" />
              <span key={`flash-${n}`} className="flash absolute inset-0 bg-white" />
              <span className="absolute inset-x-0 bottom-2 text-center text-[10px] font-semibold tracking-wide text-white/90 uppercase drop-shadow">
                sua selfie
              </span>
            </div>
          </div>
        </div>
      </div>

      <div className="overflow-hidden border-t border-white/15 py-4 short:py-3 tiny:py-2">
        <div className="marquee flex w-max gap-3 pr-3">
          {[0, 1].map((copy) =>
            Object.values(OCCASION_NAMES).map((name) => (
              <span
                key={`${copy}-${name}`}
                aria-hidden={copy === 1}
                className="rounded-full bg-white/12 px-4 py-1.5 text-sm font-medium whitespace-nowrap text-white/90"
              >
                {name}
              </span>
            )),
          )}
        </div>
      </div>
    </aside>
  )
}
