// Build-time entry: renders a public page to HTML so the prerender script can write it into the page's file.
// oxlint-disable react/only-export-components -- build-only entry, never hot-reloaded
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom'
import App from './App'

export { metaFor, PUBLIC_PATHS, APP_PATHS } from './lib/seo'

export function render(url: string) {
  return renderToString(
    <QueryClientProvider client={new QueryClient()}>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </QueryClientProvider>,
  )
}
