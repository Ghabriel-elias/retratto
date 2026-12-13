import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AuthProvider } from './lib/auth'
import { LANDINGS } from './lib/landing'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Credits } from './pages/Credits'
import { OccasionPage } from './pages/Occasion'
import { Photos } from './pages/Photos'
import { Privacy } from './pages/Privacy'
import { Studio } from './pages/Studio'
import { Terms } from './pages/Terms'

// The router comes from outside: BrowserRouter in the browser (main.tsx), StaticRouter when the build prerenders
// the public pages to HTML (entry-server.tsx).
export default function App() {
  return (
    <AuthProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<Home />} />
          {LANDINGS.map((l) => (
            <Route key={l.slug} path={'/' + l.slug} element={<OccasionPage page={l} />} />
          ))}
          <Route path="/entrar" element={<Login />} />
          <Route path="/estudio" element={<Studio />} />
          <Route path="/fotos" element={<Photos />} />
          <Route path="/creditos" element={<Credits />} />
          <Route path="/privacidade" element={<Privacy />} />
          <Route path="/termos" element={<Terms />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </AuthProvider>
  )
}
