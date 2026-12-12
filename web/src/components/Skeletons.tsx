import type { ReactNode } from 'react'

// Loading states that keep the layout of the page about to appear.

export function Bone({ className = '' }: { className?: string }) {
  return <span aria-hidden className={`skeleton block ${className}`} />
}

function Page({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className="bg-[#f5f9fc]" role="status" aria-label={label}>
      <div className="wrap py-10 sm:py-14">{children}</div>
    </div>
  )
}

export function PhotoCardSkeleton() {
  return (
    <div>
      <div className="print">
        <Bone className="aspect-[3/4] rounded-none" />
      </div>
      <Bone className="mt-3 h-4 w-2/3" />
      <Bone className="mt-2 h-3 w-1/2" />
      <Bone className="mt-2 h-3 w-4/5" />
      <div className="mt-3 flex gap-2">
        <Bone className="h-9 w-24 rounded-full" />
        <Bone className="h-9 w-24 rounded-full" />
      </div>
    </div>
  )
}

export function PhotoGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="mt-8 grid grid-cols-2 gap-x-5 gap-y-8 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <PhotoCardSkeleton key={i} />
      ))}
    </div>
  )
}

export function PhotosPageSkeleton() {
  return (
    <Page label="Carregando suas fotos">
      <Bone className="h-12 w-64" />
      <Bone className="mt-3 h-4 w-80 max-w-full" />
      <PhotoGridSkeleton />
    </Page>
  )
}

export function OccasionGridSkeleton() {
  return (
    <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
      {Array.from({ length: 10 }, (_, i) => (
        <div key={i} className="rounded-xl bg-white p-1.5 ring-1 ring-line">
          <Bone className="aspect-[3/4] rounded-lg" />
          <Bone className="mx-1 mt-2 h-3.5 w-3/4" />
          <Bone className="mx-1 mt-1.5 mb-1 h-3 w-1/2" />
        </div>
      ))}
    </div>
  )
}

function PanelSkeleton({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6">
      <div className="flex items-center gap-3">
        <Bone className="size-8 rounded-full" />
        <Bone className="h-5 w-40" />
      </div>
      <Bone className="mt-3 mb-5 ml-11 h-3.5 w-4/5" />
      {children}
    </div>
  )
}

export function StudioSkeleton() {
  return (
    <Page label="Carregando o estúdio">
      <Bone className="h-12 w-60" />
      <Bone className="mt-3 h-4 w-72 max-w-full" />
      <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,4fr)_minmax(0,8fr)]">
        <PanelSkeleton>
          <div className="grid grid-cols-3 gap-3">
            <Bone className="aspect-[3/4] rounded-lg" />
          </div>
        </PanelSkeleton>
        <PanelSkeleton>
          <OccasionGridSkeleton />
        </PanelSkeleton>
      </div>
    </Page>
  )
}

export function ProfileSkeleton() {
  return (
    <Page label="Carregando seu perfil">
      <div className="mx-auto max-w-xl">
        <Bone className="h-5 w-20" />
        <div className="mt-6 flex items-center gap-4">
          <Bone className="size-16 shrink-0 rounded-full" />
          <div className="flex-1">
            <Bone className="h-8 w-56 max-w-full" />
            <Bone className="mt-2 h-4 w-44" />
          </div>
        </div>
        <div className="mt-6 divide-y divide-line overflow-hidden rounded-2xl bg-white ring-1 ring-line">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="flex min-h-14 items-center justify-between px-5">
              <Bone className="h-4 w-28" />
              <Bone className="h-4 w-20" />
            </div>
          ))}
        </div>
        <Bone className="mt-6 h-14 w-full rounded-2xl" />
      </div>
    </Page>
  )
}
