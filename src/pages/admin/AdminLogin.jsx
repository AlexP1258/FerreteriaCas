import { useState } from 'react'
import { useAuth } from '../../context/AuthContext'
import { FiLock, FiMail, FiEye, FiEyeOff } from 'react-icons/fi'

// ─── AdminLogin ───────────────────────────────────────────────────
export default function AdminLogin({ onSuccess }) {
  const { signIn } = useAuth()
  const [email,       setEmail]       = useState('')
  const [password,    setPassword]    = useState('')
  const [showPass,    setShowPass]    = useState(false)
  const [loading,     setLoading]     = useState(false)
  const [error,       setError]       = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setLoading(true)

    try {
      await signIn(email, password)
      onSuccess?.()
    } catch (err) {
      setError('Credenciales incorrectas. Verifica tu email y contraseña.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-wood-950 flex items-center justify-center px-6">
      {/* Card de login */}
      <div className="w-full max-w-md">
        {/* Header */}
        <div className="text-center mb-12">
          <div className="w-14 h-14 bg-wood-800 border border-wood-700 flex items-center justify-center mx-auto mb-6">
            <FiLock className="text-wood-300" size={22} />
          </div>
          <h1 className="text-2xl font-display font-medium text-white tracking-wide">
            Panel Administrativo
          </h1>
          <p className="text-wood-400 text-xs mt-2 tracking-widest uppercase">
            Maderería Castillejos
          </p>
        </div>

        {/* Formulario */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Email */}
          <div className="relative group">
            <FiMail
              className="absolute left-4 top-1/2 -translate-y-1/2 text-wood-500 group-focus-within:text-wood-300 transition-colors"
              size={16}
            />
            <input
              id="admin-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="correo@ejemplo.com"
              className="w-full bg-wood-900 border border-wood-700 text-white placeholder-wood-600
                pl-12 pr-4 py-4 text-sm tracking-wide
                focus:outline-none focus:border-wood-400 transition-colors"
              aria-label="Email de administrador"
            />
          </div>

          {/* Password */}
          <div className="relative group">
            <FiLock
              className="absolute left-4 top-1/2 -translate-y-1/2 text-wood-500 group-focus-within:text-wood-300 transition-colors"
              size={16}
            />
            <input
              id="admin-password"
              type={showPass ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Contraseña"
              className="w-full bg-wood-900 border border-wood-700 text-white placeholder-wood-600
                pl-12 pr-12 py-4 text-sm tracking-wide
                focus:outline-none focus:border-wood-400 transition-colors"
              aria-label="Contraseña"
            />
            <button
              type="button"
              onClick={() => setShowPass(!showPass)}
              className="absolute right-4 top-1/2 -translate-y-1/2 text-wood-500 hover:text-wood-300 transition-colors"
              aria-label={showPass ? 'Ocultar contraseña' : 'Mostrar contraseña'}
            >
              {showPass ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>

          {/* Error */}
          {error && (
            <p className="text-red-400 text-xs tracking-wide border border-red-900/40 bg-red-900/20 px-4 py-3">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-wood-400 hover:bg-wood-300 text-wood-950 font-black uppercase tracking-[0.2em] text-xs
              py-4 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed
              flex items-center justify-center gap-3"
          >
            {loading && (
              <div className="w-4 h-4 border-2 border-wood-950/30 border-t-wood-950 rounded-full animate-spin" />
            )}
            {loading ? 'Accediendo...' : 'Ingresar al Panel'}
          </button>
        </form>

        <p className="text-center text-wood-700 text-[10px] uppercase tracking-widest mt-8">
          Acceso restringido solo a personal autorizado
        </p>
      </div>
    </div>
  )
}
