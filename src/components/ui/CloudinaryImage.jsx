import { useState, useMemo } from 'react'
import { getCloudinaryImageUrl } from '../../utils/cloudinary'

/**
 * Componente CloudinaryImage optimizado
 * 
 * @param {string} publicId - El ID público de Cloudinary
 * @param {string} alt - Texto alternativo
 * @param {string} className - Clases de Tailwind extra
 * @param {boolean} priority - Si es true, quita el lazy loading y precarga (LCP)
 * @param {number} width - Ancho para la transformación
 * @param {number} height - Alto para la transformación
 * @param {string} crop - Modo de recorte (default: 'c_fill')
 * @param {string} aspectRatio - Ratio de aspecto para evitar layout shift (ej: 'aspect-square')
 */
export default function CloudinaryImage({ 
  publicId, 
  alt = '', 
  className = '', 
  priority = false,
  width = 800,
  height = 800,
  crop = 'c_fill',
  aspectRatio = 'aspect-square'
}) {
  const [isLoaded, setIsLoaded] = useState(false)
  const [hasError, setHasError] = useState(false)

  const imageUrl = useMemo(() => {
    return getCloudinaryImageUrl(publicId, { width, height, crop })
  }, [publicId, width, height, crop])

  return (
    <div className={`relative overflow-hidden ${aspectRatio} ${className} bg-sand-100`}>
      {/* Placeholder / Skeleton */}
      {!isLoaded && !hasError && (
        <div className="absolute inset-0 animate-pulse bg-sand-200" />
      )}

      {/* Fallback en caso de error */}
      {hasError && (
        <div className="absolute inset-0 flex items-center justify-center bg-sand-100 text-sand-400 text-[10px] font-bold uppercase tracking-widest text-center px-4">
          Error al cargar imagen
        </div>
      )}

      <img
        src={imageUrl}
        alt={alt}
        loading={priority ? 'eager' : 'lazy'}
        decoding={priority ? 'sync' : 'async'}
        onLoad={() => setIsLoaded(true)}
        onError={() => setHasError(true)}
        className={`
          w-full h-full object-cover transition-all duration-700
          ${isLoaded ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}
        `}
      />
    </div>
  )
}
