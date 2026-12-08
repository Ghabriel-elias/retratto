import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AuthProvider } from './lib/auth'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Privacy } from './pages/Privacy'
import { Studio } from './pages/Studio'
import { Terms } from './pages/Terms'

// HashRouter: GitHub Pages has no server-side rewrites for client routes.
export default function App() {
  return (
    <AuthProvider>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/entrar" element={<Login />} />
            <Route path="/estudio" element={<Studio />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="/termos" element={<Terms />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </HashRouter>
    </AuthProvider>
  )
}
