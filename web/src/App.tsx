import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { AuthProvider } from './lib/auth'
import { Home } from './pages/Home'
import { Login } from './pages/Login'
import { Credits } from './pages/Credits'
import { Photos } from './pages/Photos'
import { Privacy } from './pages/Privacy'
import { Studio } from './pages/Studio'
import { Terms } from './pages/Terms'

// GitHub Pages has no rewrites for client routes: the build copies index.html to 404.html, so a direct
// visit to /retratto/estudio still loads the app, and the router reads the real path.
export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Layout>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/entrar" element={<Login />} />
            <Route path="/estudio" element={<Studio />} />
            <Route path="/fotos" element={<Photos />} />
            <Route path="/creditos" element={<Credits />} />
            <Route path="/privacidade" element={<Privacy />} />
            <Route path="/termos" element={<Terms />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  )
}
