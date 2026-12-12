import type { ReactNode } from 'react'
import { LEGAL_UPDATED } from '../lib/legal'

export function LegalPage({ title, intro, children }: { title: string; intro: string; children: ReactNode }) {
  return (
    <article className="wrap max-w-3xl py-12 sm:py-16">
      <h1 className="display text-[clamp(38px,6vw,56px)]">{title}</h1>
      <p className="mt-2 text-sm text-muted">Atualizado em {LEGAL_UPDATED}</p>
      <p className="mt-6 text-lg">{intro}</p>
      <div className="legal mt-10">{children}</div>
    </article>
  )
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-line py-7">
      <h2 className="text-xl font-semibold">{title}</h2>
      <div className="mt-3 space-y-3 text-[#2e3a45]">{children}</div>
    </section>
  )
}
