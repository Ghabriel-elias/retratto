import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'

export function Layout({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-black/5 bg-white/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
          <Link to="/" className="text-lg font-bold tracking-tight">
            Retratto<span className="text-brand-600">.</span>
          </Link>
          <nav className="flex items-center gap-3 text-sm">
            {user ? (
              <>
                <span className="hidden text-black/60 sm:inline">
                  {user.credits} {user.credits === 1 ? 'crédito' : 'créditos'}
                </span>
                <Link to="/estudio" className="rounded-full bg-brand-600 px-4 py-1.5 font-medium text-white hover:bg-brand-700">
                  Meu estúdio
                </Link>
                <button onClick={signOut} className="text-black/60 hover:text-black">
                  Sair
                </button>
              </>
            ) : (
              <Link to="/entrar" className="rounded-full bg-ink px-4 py-1.5 font-medium text-white hover:bg-black">
                Entrar
              </Link>
            )}
          </nav>
        </div>
      </header>
      <main className="flex-1">{children}</main>
      <footer className="border-t border-black/5 py-6 text-center text-xs text-black/50">
        As selfies não ficam guardadas. As fotos geradas são apagadas automaticamente em 72 horas.
      </footer>
    </div>
  )
}
