import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { QueryClientProvider } from '@tanstack/react-query'
import App from './App.tsx'
import { queryClient } from './lib/queries'
import { api } from './lib/api'

// Links saved before the switch from hash routes (/retratto/#/estudio) keep working.
if (location.hash.startsWith('#/')) {
  history.replaceState(null, '', import.meta.env.BASE_URL + location.hash.slice(2))
}

sessionStorage.removeItem('stale-reload')

// The free API server sleeps when idle: start waking it as soon as any page opens, before the first real request.
api.wake()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)
