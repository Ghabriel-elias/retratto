import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Spinner } from './Spinner'
import { api } from '../lib/api'
import { useAuth } from '../lib/auth'
import { creditsLabel } from '../lib/format'

// The account lives in a menu under the initial in the header: no separate profile page.
export function AccountMenu({ light }: { light: boolean }) {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState('')
  const box = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)

  function close() {
    setOpen(false)
    setConfirming(false)
    setError('')
  }

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!box.current?.contains(e.target as Node)) close()
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      close()
      button.current?.focus()
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!user) return null
  const first = user.name.trim().split(' ')[0]

  async function leave() {
    close()
    await signOut()
    navigate('/')
  }

  async function deleteAccount() {
    setDeleting(true)
    setError('')
    try {
      await api.deleteAccount()
      close()
      await signOut()
      navigate('/')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div ref={box} className="relative">
      <button
        ref={button}
        onClick={() => (open ? close() : setOpen(true))}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Minha conta"
        className={`grid size-10 shrink-0 place-items-center rounded-full text-base font-bold transition ${
          light ? 'bg-white text-brand hover:bg-brand-soft' : 'bg-ink text-white hover:bg-brand-deep'
        } ${open ? (light ? 'ring-2 ring-white/60 ring-offset-2 ring-offset-brand' : 'ring-2 ring-brand ring-offset-2') : ''}`}
      >
        {first.charAt(0).toUpperCase()}
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Minha conta"
          className="pop absolute top-full right-0 z-50 mt-2 w-72 overflow-hidden rounded-2xl bg-white text-ink shadow-[0_24px_60px_-20px_rgb(3_30_50/0.45)] ring-1 ring-line"
        >
          <div className="flex items-center gap-3 px-4 pt-4 pb-3">
            <span className="display grid size-11 shrink-0 place-items-center rounded-full bg-brand text-xl text-white" aria-hidden>
              {first.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="truncate font-semibold">{user.name}</p>
              <p className="truncate text-sm text-muted">{user.email}</p>
            </div>
          </div>
          <Link
            to="/creditos"
            onClick={close}
            className="mx-4 mb-3 flex items-center justify-between rounded-xl bg-[#f5f9fc] px-3 py-2.5 text-sm transition hover:bg-[#eaf2f8]"
          >
            <span className="text-muted">Créditos</span>
            <span className="font-semibold">{creditsLabel(user.credits)}</span>
          </Link>

          {confirming ? (
            <div className="rise border-t border-line p-4">
              <p className="font-semibold">Excluir tudo mesmo, {first}?</p>
              <p className="mt-1 text-sm text-muted">Sua conta, seus créditos e suas fotos somem na hora. Não dá para desfazer.</p>
              <div className="mt-3 flex gap-2">
                <button
                  disabled={deleting}
                  onClick={deleteAccount}
                  className="btn min-h-9 flex-1 bg-ink px-3 text-sm whitespace-nowrap text-white hover:bg-black disabled:opacity-60"
                >
                  {deleting ? <Spinner label="Excluindo" /> : 'Sim, excluir'}
                </button>
                <button
                  disabled={deleting}
                  onClick={() => setConfirming(false)}
                  className="btn min-h-9 flex-1 bg-white px-3 text-sm text-muted ring-1 ring-line hover:text-ink"
                >
                  Cancelar
                </button>
              </div>
              {error && <p className="mt-2 text-sm font-medium text-brand-deep">{error}</p>}
            </div>
          ) : (
            <>
              <div className="border-t border-line p-1.5">
                <Item to="/estudio" onClick={close} icon={<IconPlus />}>Nova foto</Item>
                <Item to="/fotos" onClick={close} icon={<IconPhotos />}>Minhas fotos</Item>
                <Item to="/creditos" onClick={close} icon={<IconCoin />}>Comprar créditos</Item>
                {!user.email_verified && (
                  <Item to="/estudio" onClick={close} icon={<IconMail />}>
                    Confirmar e-mail
                  </Item>
                )}
              </div>
              <div className="border-t border-line p-1.5">
                <Item onClick={leave} icon={<IconExit />}>Sair</Item>
                <Item onClick={() => setConfirming(true)} icon={<IconTrash />} muted>
                  Excluir conta
                </Item>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}

function Item({ to, onClick, icon, muted, children }: { to?: string; onClick?: () => void; icon: ReactNode; muted?: boolean; children: ReactNode }) {
  const cls = `flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[15px] font-medium transition hover:bg-[#f5f9fc] focus-visible:bg-[#f5f9fc] focus-visible:outline-none ${
    muted ? 'text-muted hover:text-ink' : 'text-ink'
  }`
  const inner = (
    <>
      <span className="text-muted">{icon}</span>
      {children}
    </>
  )
  return to ? (
    <Link role="menuitem" to={to} onClick={onClick} className={cls}>
      {inner}
    </Link>
  ) : (
    <button role="menuitem" onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}

const icon = { viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, 'aria-hidden': true, className: 'size-[18px]' } as const

function IconPlus() {
  return (
    <svg {...icon}>
      <path d="M10 4.5v11M4.5 10h11" strokeLinecap="round" />
    </svg>
  )
}

function IconPhotos() {
  return (
    <svg {...icon}>
      <rect x="3" y="4" width="14" height="12" rx="2" />
      <path d="M3.5 13.5l3.8-3.8 3 3 2-2 4.2 4.2" strokeLinejoin="round" />
      <circle cx="13" cy="7.8" r="1.2" />
    </svg>
  )
}

function IconCoin() {
  return (
    <svg {...icon}>
      <circle cx="10" cy="10" r="6.5" />
      <path d="M10 6.8v6.4M12 8.2c-.4-.6-1.1-.9-2-.9-1.1 0-1.9.6-1.9 1.4 0 1.9 4 1 4 2.8 0 .8-.9 1.4-2.1 1.4-.9 0-1.7-.4-2.1-1" strokeLinecap="round" />
    </svg>
  )
}

function IconMail() {
  return (
    <svg {...icon}>
      <rect x="3" y="5" width="14" height="10" rx="2" />
      <path d="M3.5 6l6.5 5 6.5-5" strokeLinejoin="round" />
    </svg>
  )
}

function IconExit() {
  return (
    <svg {...icon}>
      <path d="M8 4H5.5A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8M12.5 6.5L16 10l-3.5 3.5M16 10H8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function IconTrash() {
  return (
    <svg {...icon}>
      <path d="M4 6h12M8 6V4.5h4V6M6 6l.7 9.5h6.6L14 6M8.7 9v4M11.3 9v4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
