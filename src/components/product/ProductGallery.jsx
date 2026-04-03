import { useState } from 'react'
import CloudinaryImage from '../ui/CloudinaryImage'
import { FiChevronLeft, FiChevronRight, FiSearch } from 'react-icons/fi'

/**
 * Galería de Productos Premium con Zoom al mover el cursor
 * 
 * @param {string[]} images - Lista de publicIds de Cloudinary
 * @param {string} alt - Texto descriptivo
 */
export default function ProductGallery({ images = [], alt = 'Producto' }) {
  // En este catálogo, cada producto tiene una imagen principal,
  // pero podemos manejar una galería si le pasamos un array.
  // Como fallback, si recibimos un string, lo convertimos en array.
  const galleryImages = Array.isArray(images) ? images : [images]
  const [activeIndex, setActiveIndex] = useState(0)
  const [zoomStyle, setZoomStyle] = useState({ transformOrigin: 'center center', transform: 'scale(1)' })

  if (galleryImages.length === 0) return null

  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect()
    const x = ((e.pageX - left - window.scrollX) / width) * 100
    const y = ((e.pageY - top - window.scrollY) / height) * 100
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: 'scale(1.8)',
    })
  }

  const handleMouseLeave = () => {
    setZoomStyle({ transformOrigin: 'center center', transform: 'scale(1)' })
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Contenedor Imagen Principal (con Zoom) */}
      <div 
        className="relative aspect-square overflow-hidden bg-white border border-sand-100 group shadow-lg"
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <div 
          className="w-full h-full transition-transform duration-300 ease-out cursor-zoom-in"
          style={zoomStyle}
        >
          <CloudinaryImage 
            publicId={galleryImages[activeIndex]} 
            alt={`${alt} view ${activeIndex + 1}`}
            width={1200} // Resolución alta para el zoom
            height={1200}
            priority={true} // Prioritaria ya que es la principal
            className="w-full h-full object-cover"
            aspectRatio="aspect-square"
          />
        </div>

        {/* Indicador visual de zoom */}
        <div className="absolute bottom-4 right-4 bg-wood-950/20 backdrop-blur-md p-2 rounded-full opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
          <FiSearch className="text-white" size={20} />
        </div>

        {/* Controles de Navegación (si hay más de una imagen) */}
        {galleryImages.length > 1 && (
          <div className="absolute inset-x-4 top-1/2 -translate-y-1/2 flex justify-between pointer-events-none">
            <button 
              onClick={(e) => {
                e.stopPropagation()
                setActiveIndex((prev) => (prev === 0 ? galleryImages.length - 1 : prev - 1))
              }}
              className="p-3 bg-white/50 hover:bg-white backdrop-blur-sm pointer-events-auto transition-all shadow-xl active:scale-90"
            >
              <FiChevronLeft size={24} />
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation()
                setActiveIndex((prev) => (prev === galleryImages.length - 1 ? 0 : prev + 1))
              }}
              className="p-3 bg-white/50 hover:bg-white backdrop-blur-sm pointer-events-auto transition-all shadow-xl active:scale-90"
            >
              <FiChevronRight size={24} />
            </button>
          </div>
        )}
      </div>

      {/* Miniaturas (Thumbnails) */}
      {galleryImages.length > 1 && (
        <div className="flex gap-4 overflow-x-auto pb-2 custom-scrollbar">
          {galleryImages.map((img, idx) => (
            <button
              key={`${img}-${idx}`}
              onClick={() => setActiveIndex(idx)}
              className={`
                relative shrink-0 w-24 aspect-square border-2 transition-all overflow-hidden
                ${activeIndex === idx ? 'border-wood-800 scale-95' : 'border-transparent opacity-60 hover:opacity-100'}
              `}
            >
              <CloudinaryImage 
                publicId={img} 
                alt={`${alt} thumbnail ${idx + 1}`}
                width={200} 
                height={200}
                aspectRatio="aspect-square"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
