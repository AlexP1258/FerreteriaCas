import { useState, useEffect } from 'react'
import { FiZap, FiArrowRight, FiClock, FiChevronLeft, FiChevronRight } from 'react-icons/fi'
import { useProducts } from '../hooks/useProducts'
import BannerProductCard from '../components/ui/BannerProductCard'

export default function OfertasFlash() {
  const { campaignProducts, activeCampaign, setShowOffersOnly, loading, tick } = useProducts()
  const [timeLeft, setTimeLeft] = useState({ h: 0, m: 0, s: 0 })

  // Los productos ya vienen filtrados por campaña y con estado de oferta desde el contexto
  const featuredInCampaign = campaignProducts

  useEffect(() => {
    if (!activeCampaign?.end_date) return

    const timer = setInterval(() => {
      const now = new Date().getTime()
      const end = new Date(activeCampaign.end_date).getTime()
      const diff = end - now

      if (diff <= 0) {
        setTimeLeft({ h: 0, m: 0, s: 0 })
        clearInterval(timer)
      } else {
        const h = Math.floor(diff / (1000 * 60 * 60))
        const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
        const s = Math.floor((diff % (1000 * 60)) / 1000)
        setTimeLeft({ h, m, s })
      }
    }, 1000)

    return () => clearInterval(timer)
  }, [activeCampaign?.end_date])

  useEffect(() => {
    const carousel = document.getElementById('offer-carousel')
    if (!carousel || featuredInCampaign.length <= 1) return

    const interval = setInterval(() => {
        const scrollStep = carousel.offsetWidth
        if (carousel.scrollLeft + carousel.offsetWidth >= carousel.scrollWidth - 10) {
            carousel.scrollTo({ left: 0, behavior: 'smooth' })
        } else {
            carousel.scrollBy({ left: scrollStep, behavior: 'smooth' })
        }
    }, 5000)

    return () => clearInterval(interval)
  }, [featuredInCampaign.length])

  const handleGoToOffers = () => {
    setShowOffersOnly(true)
    document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth' })
  }

  if (!activeCampaign) return null

  return (
    <section className="relative py-24 bg-wood-950 overflow-hidden" id="ofertas">
      {/* Dynamic Glow background */}
      <div className="absolute top-0 right-0 w-[800px] h-[800px] bg-orange-600/5 rounded-full blur-[150px] -translate-y-1/2 translate-x-1/2 pointer-events-none" />
      
      <div className="max-w-7xl mx-auto px-6 lg:px-12 relative z-10">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-16 items-start">
            
            {/* Left: Campaign Info & Timer (4 cols) */}
            <div className="xl:col-span-5 space-y-12">
                <div className="space-y-8">
                    <div className="inline-flex items-center gap-3 bg-orange-600 text-white px-4 py-2 rounded-none">
                        <FiZap className="animate-pulse" />
                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Promoción Exclusiva</span>
                    </div>
                    
                    <div className="space-y-6">
                        <h2 className="text-5xl md:text-7xl font-display font-medium text-white leading-[1] transition-all">
                            {activeCampaign.title}
                        </h2>
                        <p className="text-white/40 text-base max-w-sm font-light leading-relaxed uppercase tracking-[0.15em]">
                            {activeCampaign.description}
                        </p>
                    </div>
                </div>

                {/* Countdown Grid */}
                <div className="grid grid-cols-3 gap-6 max-w-xs border-y border-white/10 py-10">
                    {[
                        { v: timeLeft.h, l: 'Horas' },
                        { v: timeLeft.m, l: 'Minutos' },
                        { v: timeLeft.s, l: 'Segundos' },
                    ].map((t, i) => (
                        <div key={i} className="space-y-2">
                             <div className="text-4xl md:text-5xl font-display font-bold text-orange-500 tabular-nums">
                                {String(t.v).padStart(2, '0')}
                             </div>
                             <div className="text-[8px] uppercase tracking-widest text-white/30 font-black">{t.l}</div>
                        </div>
                    ))}
                </div>

                <div className="flex flex-col sm:flex-row gap-6">
                    <button 
                        onClick={handleGoToOffers}
                        className="group bg-white text-wood-950 px-8 py-5 transition-all flex items-center justify-between gap-8 shadow-2xl hover:bg-orange-600 hover:text-white"
                    >
                        <span className="text-[10px] font-black uppercase tracking-[0.2em]">Ver Catálogo de Ofertas</span>
                        <FiArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
                    </button>
                </div>
            </div>

            {/* Right: Featured Products Carousel (7 cols + 1 offset) */}
            <div className="xl:col-span-7 xl:col-start-6 relative group/carousel">
                {featuredInCampaign.length > 0 ? (
                    <div className="space-y-8">
                        <div className="flex items-center justify-between border-b border-white/10 pb-4">
                            <span className="text-white/30 text-[10px] font-black uppercase tracking-widest flex items-center gap-2">
                                <FiClock className="text-orange-500" /> Selección Destacada
                            </span>
                            <div className="flex gap-4">
                                <button 
                                    onClick={() => {
                                        const carousel = document.getElementById('offer-carousel')
                                        carousel.scrollBy({ left: -carousel.offsetWidth, behavior: 'smooth' })
                                    }}
                                    className="p-3 border border-white/10 text-white/40 hover:text-white hover:bg-orange-600 transition-all rounded-full"
                                >
                                    <FiChevronLeft size={20} />
                                </button>
                                <button 
                                    onClick={() => {
                                        const carousel = document.getElementById('offer-carousel')
                                        carousel.scrollBy({ left: carousel.offsetWidth, behavior: 'smooth' })
                                    }}
                                    className="p-3 border border-white/10 text-white/40 hover:text-white hover:bg-orange-600 transition-all rounded-full"
                                >
                                    <FiChevronRight size={20} />
                                </button>
                            </div>
                        </div>

                        <div 
                            id="offer-carousel"
                            className="flex gap-0 overflow-x-auto pb-12 snap-x snap-mandatory no-scrollbar scroll-smooth"
                        >
                            {featuredInCampaign.map((product) => (
                                <div key={product.id} className="snap-center min-w-full flex items-center justify-center p-2">
                                    <div className="w-full max-w-[600px]">
                                        <BannerProductCard product={product} />
                                    </div>
                                </div>
                            ))}
                            {/* Card extra para ver todo */}
                            <div 
                                onClick={handleGoToOffers}
                                className="snap-center min-w-full flex items-center justify-center p-2"
                            >
                                <div className="w-full max-w-[600px] aspect-[16/10] sm:aspect-video border-2 border-dashed border-white/20 bg-white/5 flex flex-col items-center justify-center gap-6 cursor-pointer hover:bg-orange-600/20 hover:border-orange-600 transition-all group/seeall duration-500 shadow-2xl">
                                    <div className="p-6 rounded-full bg-white/5 group-hover/seeall:bg-orange-600 group-hover/seeall:scale-110 transition-all duration-500 shadow-xl">
                                        <FiArrowRight size={32} className="text-white" />
                                    </div>
                                    <div className="text-center space-y-2">
                                        <p className="text-[10px] font-black uppercase tracking-[0.3em] text-white">Explora el resto</p>
                                        <p className="text-2xl font-display font-medium text-orange-500">Ver Catálogo Completo</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        {/* Progress Bar (Decorative) */}
                        <div className="h-0.5 w-full bg-white/5 relative">
                             <div className="absolute top-0 left-0 h-full bg-orange-600 w-1/3 shadow-[0_0_10px_rgba(234,88,12,0.5)]" />
                        </div>
                    </div>
                ) : (
                    <div className="h-[400px] border border-dashed border-white/10 flex items-center justify-center text-white/20 text-xs uppercase tracking-widest">
                        Explora los productos en oferta abajo
                    </div>
                )}
            </div>

        </div>
      </div>
    </section>
  )
}

