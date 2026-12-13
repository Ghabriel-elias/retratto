/** A small spinning ring for buttons that are waiting on the server. Inherits the text colour. */
export function Spinner({ label = 'Carregando' }: { label?: string }) {
  return (
    <span role="status" className="inline-flex items-center">
      <span aria-hidden className="size-5 animate-spin rounded-full border-2 border-current border-t-transparent opacity-90" />
      <span className="sr-only">{label}</span>
    </span>
  )
}
