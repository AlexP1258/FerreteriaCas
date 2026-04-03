import { useState, useEffect } from 'react'
import { FiShoppingCart, FiMenu, FiX } from 'react-icons/fi'
import logoImage from '../../assets/logo_castillejos.png'
import { useCartContext } from '../../context/CartContext'
import { BUSINESS_INFO } from '../../config/constants'

const NAV_LINKS = [
  { label: 'Inicio',    href: '#hero' },
  { label: 'Sobre nosotros',  href: '#about' },
  { label: 'Productos',   href: '#catalogo' },
  { label: 'Encuéntranos', href: '#contacto' },
]

export default function Navbar({ onOpenCart }) {
  const { itemCount } = useCartContext()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled]     = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-700
        ${(scrolled || mobileOpen) 
          ? 'bg-wood-950 border-b border-wood-800/50 py-3 shadow-2xl' 
          : 'bg-wood-950/40 backdrop-blur-sm py-5'}`}
    >
      <nav className="max-w-7xl mx-auto px-6 lg:px-12 flex items-center justify-between" aria-label="Navegación principal">
        
        {/* Logo Oficial */}
        <a href="#hero" className="flex items-center gap-4 group transition-all hover:scale-105" aria-label="Ir al inicio">
          <div className="relative flex items-center justify-center">
            <div className="absolute inset-0 bg-wood-200/10 blur-xl group-hover:bg-wood-200/20 transition-all rounded-full" />
            <img 
              src={logoImage} 
              alt="Logo Castillejos" 
              className="relative w-12 h-12 md:w-20 md:h-20 object-contain drop-shadow-2xl"
            />
          </div>
          <div className="hidden sm:flex flex-col">
            <span className="font-display font-black text-lg md:text-xl text-white tracking-tight leading-none uppercase">
              CASTILLEJOS
            </span>
            <span className="text-[9px] uppercase tracking-[0.3em] font-medium text-wood-300">
              Maderería & Ferretería
            </span>
          </div>
        </a>

        {/* Links Desktop */}
        <ul className="hidden lg:flex items-center gap-10">
          {NAV_LINKS.map((link) => (
            <li key={link.href}>
              <a
                href={link.href}
                className="nav-link !text-white/80 hover:!text-white after:!bg-wood-200"
              >
                {link.label}
              </a>
            </li>
          ))}
        </ul>

        {/* Acciones */}
        <div className="flex items-center gap-6">
          {/* Shopping Cart Button */}
          <button
            onClick={onOpenCart}
            aria-label={`Abrir pedido (${itemCount} artículos)`}
            className="relative p-2 text-white hover:text-wood-200 transition-all duration-300 group"
          >
            <FiShoppingCart size={22} className="group-hover:scale-110 transition-transform" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-orange-600 text-white text-[10px] font-bold
                rounded-full w-5 h-5 flex items-center justify-center shadow-[0_0_15px_rgba(166,124,82,0.4)]">
                {itemCount}
              </span>
            )}
          </button>


          {/* Hamburguesa Móvil */}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="lg:hidden p-2 text-white focus:outline-none"
          >
            {mobileOpen ? <FiX size={26} /> : <FiMenu size={26} />}
          </button>
        </div>
      </nav>

      {/* Móvil Navegación */}
      <div
        className={`lg:hidden fixed inset-0 transition-all duration-500 ease-in-out z-[-1] bg-wood-950
          ${mobileOpen ? 'translate-x-0 opacity-100' : 'translate-x-full opacity-0 pointer-events-none'}`}
      >
        <div className="flex flex-col h-full pt-32 pb-12 px-10 overflow-y-auto">
          <ul className="flex flex-col gap-10">
            {NAV_LINKS.map((link, idx) => (
              <li 
                key={link.href} 
                className={`transition-all duration-500 delay-[${idx * 75}ms] ${mobileOpen ? 'translate-x-0 opacity-100' : 'translate-x-12 opacity-0'}`}
              >
                <a
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className="group flex flex-col"
                >
                  <span className="text-4xl sm:text-5xl font-display font-medium text-white/60 group-hover:text-white transition-all transform group-active:scale-95 leading-tight">
                    {link.label}
                  </span>
                  <div className="h-px w-8 bg-wood-400 group-hover:w-full transition-all duration-500 mt-4 opacity-30" />
                </a>
              </li>
            ))}
          </ul>

          
          <div className="mt-auto pt-20 border-t border-white/5">
            <p className="text-wood-400 text-[10px] uppercase tracking-[0.4em] font-bold mb-6">Expertos en Carpintería</p>
            <div className="space-y-2">
              <a href={`tel:${BUSINESS_INFO.phone.replace(/\s/g, '')}`} className="block text-2xl font-display font-bold text-white hover:text-wood-200 transition-colors">
                Maderería Castillejos
              </a>
              <p className="text-white/40 text-sm">Tradición que se siente en cada veta.</p>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}
