import { useState, useEffect, lazy, Suspense } from 'react'
import { Toaster } from 'react-hot-toast'

// Layout
import Navbar    from './components/layout/Navbar'
import Footer    from './components/layout/Footer'

// Secciones del sitio público
import Hero         from './sections/Hero'
import About        from './sections/About'
import OfertasFlash from './sections/OfertasFlash'
import Catalog      from './sections/Catalog'
import Contact      from './sections/Contact'

// Carrito
import CartDrawer  from './components/cart/CartDrawer'
import WhatsAppFAB from './components/ui/WhatsAppFAB'

// Panel Admin — lazy loaded para no incluir en el bundle del sitio público
import { AuthProvider, useAuth } from './context/AuthContext'
const AdminLogin     = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))

// ─── Detección de ruta /admin (sin react-router) ──────────────────
const isAdminPath = window.location.pathname.startsWith('/admin')

// ─── Fallback de carga para el panel admin ─────────────────────────
function AdminLoadingFallback() {
  return (
    <div className="min-h-screen bg-wood-950 flex items-center justify-center">
      <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
    </div>
  )
}

// ─── Contenido del Panel Admin (con estado de sesión) ─────────────
function AdminSection() {
  const { user, loading } = useAuth()
  const [showDash, setShowDash] = useState(false)

  // Cuando hay usuario → mostrar dashboard
  useEffect(() => {
    if (!loading) setShowDash(!!user)
  }, [user, loading])

  if (loading) return <AdminLoadingFallback />

  if (showDash && user) return <AdminDashboard />
  return <AdminLogin onSuccess={() => setShowDash(true)} />
}

// ─── Root component ───────────────────────────────────────────────
export default function App() {
  const [cartOpen, setCartOpen] = useState(false)

  return (
    <AuthProvider>
      {isAdminPath ? (
        // ── Panel Administrativo (lazy + Suspense) ────────────────
        <Suspense fallback={<AdminLoadingFallback />}>
          <AdminSection />
        </Suspense>
      ) : (
        // ── Sitio Público ─────────────────────────────────────────
        <>
          <Toaster position="top-center" reverseOrder={false} />
          <Navbar onOpenCart={() => setCartOpen(true)} />
          <main>
            <Hero />
            <About />
            <OfertasFlash />
            <Catalog />
            <Contact />
          </main>
          <Footer />
          <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
          <WhatsAppFAB isCartOpen={cartOpen} />
        </>
      )}
    </AuthProvider>
  )
}
