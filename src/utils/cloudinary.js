// ─── Utilidad de imágenes Cloudinary ─────────────────────────────
// Centraliza la construcción de URLs con transformaciones optimizadas.
// NUNCA se expone API Secret aquí — solo se usa el cloud_name público.

const CLOUD_NAME   = import.meta.env.VITE_CLOUDINARY_CLOUD_NAME
const UPLOAD_PRESET = import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || 'castillejos_unsigned'

// Imagen de fallback: placeholder madera (URL pública de Cloudinary)
// Cámbiala por tu propio asset de fallback en Cloudinary
const FALLBACK_URL = `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/c_fill,w_500,h_500,f_auto,q_auto/v1/castillejos/placeholder_madera`

// Fallback genérico cuando no hay cloud name configurado
const GENERIC_FALLBACK = 'https://images.unsplash.com/photo-1589939705384-5185138a04b9?q=80&w=500&h=500&fit=crop'

/**
 * Construye la URL optimizada de una imagen en Cloudinary.
 *
 * @param {string|null} cloudinaryId  - El public_id almacenado en la BD (ej: "castillejos/tornillos")
 * @param {object} options            - Opciones de transformación opcionales
 * @param {number} options.width      - Ancho (default: 500)
 * @param {number} options.height     - Alto (default: 500)
 * @param {string} options.crop       - Modo de recorte (default: 'c_fill')
 * @returns {string}                  - URL completa de Cloudinary
 */
export function getCloudinaryImageUrl(cloudinaryId, options = {}) {
  if (!CLOUD_NAME) {
    console.warn('[cloudinary] VITE_CLOUDINARY_CLOUD_NAME no está definido.')
    return GENERIC_FALLBACK
  }

  if (!cloudinaryId) {
    return GENERIC_FALLBACK
  }

  const {
    width  = 500,
    height = 500,
    crop   = 'c_fill',
  } = options

  const transforms = [
    crop,
    `w_${width}`,
    `h_${height}`,
    'f_auto',    // formato automático (webp/avif según el navegador)
    'q_auto',    // calidad automática según conexión
    'dpr_auto',  // optimización para pantallas retina
    'c_limit',   // evita escalar imágenes pequeñas más allá de su tamaño original
  ].join(',')

  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transforms}/${cloudinaryId}`
}

/**
 * Sube una imagen a Cloudinary usando un unsigned upload preset.
 * Solo se usa desde el panel admin. NUNCA expone el API Secret.
 *
 * @param {File} file         - Archivo de imagen a subir
 * @param {string} folder     - Carpeta destino en Cloudinary
 * @returns {Promise<string>} - public_id de la imagen subida
 */
export async function uploadToCloudinary(file, folder = 'castillejos') {
  if (!CLOUD_NAME) throw new Error('VITE_CLOUDINARY_CLOUD_NAME no configurado')

  const formData = new FormData()
  formData.append('file', file)
  formData.append('upload_preset', UPLOAD_PRESET)
  formData.append('folder', folder)

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`,
    { method: 'POST', body: formData }
  )

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message || 'Error al subir imagen a Cloudinary')
  }

  const data = await response.json()
  return data.public_id  // ← Esto es lo que guardamos en la BD como cloudinary_id
}

export { UPLOAD_PRESET }
