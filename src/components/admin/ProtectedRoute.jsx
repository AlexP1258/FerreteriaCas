import { useAuth } from '../../context/AuthContext'

// ─── ProtectedRoute ───────────────────────────────────────────────
// Renderiza `children` solo si hay sesión activa.
// Si está cargando → spinner. Si no hay sesión → llama onRedirect.

export default function ProtectedRoute({ children, onRedirect }) {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-wood-950 flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    )
  }

  if (!user) {
    onRedirect?.()
    return null
  }

  return children
}
