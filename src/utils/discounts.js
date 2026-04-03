/**
 * Lógica centralizada para cálculo de descuentos y beneficios comerciales.
 * Soporta tipos: percentage, bundle (2x1, 3x2), gift.
 */

export const DISCOUNT_TYPES = {
  NONE: 'none',
  PERCENTAGE: 'percentage',
  BUNDLE: 'promo', // Cambiado a 'promo' para coincidir con la base de datos (bundle_buy/pay)
  GIFT: 'gift'
}

/**
 * Determina si el descuento de un producto está activo basándose en sus fechas.
 * Esta es la ÚNICA fuente de verdad para el estado de una oferta.
 */
export function isDiscountActive(product, now = new Date()) {
  if (!product || !product.is_offer) return false

  // Si no tiene fecha de inicio, se considera iniciado.
  const start = product.offer_start_date ? new Date(product.offer_start_date) : null
  const hasStarted = !start || start <= now

  // Si no tiene fecha de fin, se considera que no expira.
  const end = product.offer_end_date ? new Date(product.offer_end_date) : null
  const hasNotEnded = !end || end > now

  return hasStarted && hasNotEnded
}

/**
 * Calcula el precio unitario real de un producto (aplicando lógica de expiración).
 */
export function getEffectivePrice(product, now = new Date()) {
  const isActive = isDiscountActive(product, now)
  
  // Si el descuento es porcentual y ya expiró, volvemos al precio original.
  if (product.discount_type === DISCOUNT_TYPES.PERCENTAGE && !isActive && product.original_price) {
    return Number(product.original_price)
  }
  
  // En cualquier otro caso (incluyendo bundles o regalos expirados), el precio unitario es p.price.
  return Number(product.price)
}

/**
 * Calcula el precio total de una línea basándose en las reglas de negocio y vigencia.
 */
export function calculateLinePrice(product, quantity = 1, now = new Date()) {
  const isActive = isDiscountActive(product, now)
  const basePrice = getEffectivePrice(product, now)
  
  let total = basePrice * quantity
  let originalTotal = Number(product.original_price || product.price) * quantity
  let label = null

  // Si el descuento no está activo, el producto NO TIENE oferta para el sistema.
  if (!isActive) {
    return {
      total: Number(total.toFixed(2)),
      unitPrice: Number(basePrice.toFixed(2)),
      originalTotal: Number(originalTotal.toFixed(2)),
      label: null,
      isOfferUI: false // Forzamos a no mostrar UI de oferta
    }
  }

  // Lógica de beneficios adicionales si el descuento está ACTIVO
  const type = product.discount_type
  switch (type) {
    case DISCOUNT_TYPES.PERCENTAGE:
      label = `-${product.discount_value}%`
      break

    case DISCOUNT_TYPES.BUNDLE:
      // Ejemplo: 2x1 (buy 2 pay 1)
      const buy = Number(product.bundle_buy || 2)
      const pay = Number(product.bundle_pay || 1)
      
      if (quantity >= buy) {
        const sets = Math.floor(quantity / buy)
        const remainder = quantity % buy
        total = (sets * pay * basePrice) + (remainder * basePrice)
      }
      label = `${buy}x${pay}`
      break

    case DISCOUNT_TYPES.GIFT:
      label = `+ REGALO`
      break
  }

  return {
    total: Number(total.toFixed(2)),
    unitPrice: Number(basePrice.toFixed(2)),
    originalTotal: Number(originalTotal.toFixed(2)),
    label
  }
}

/**
 * Genera el badge de descuento basado en la lógica del producto y su vigencia.
 */
export function getDiscountBadge(product, now = new Date()) {
  if (!isDiscountActive(product, now)) return null

  const type = product.discount_type
  if (type === DISCOUNT_TYPES.PERCENTAGE) return `-${product.discount_value}%`
  if (type === DISCOUNT_TYPES.BUNDLE) return `${product.bundle_buy}x${product.bundle_pay}`
  if (type === DISCOUNT_TYPES.GIFT) return `REGALO`
  
  return product.discount_label || 'Oferta'
}

/**
 * Retorna la clase de Tailwind para el color del badge según el tipo de descuento.
 */
export function getBadgeColor(type) {
  switch (type) {
    case DISCOUNT_TYPES.PERCENTAGE: return 'bg-orange-600'
    case DISCOUNT_TYPES.GIFT:       return 'bg-emerald-600'
    case DISCOUNT_TYPES.BUNDLE:     return 'bg-violet-600'
    default:                        return 'bg-orange-600'
  }
}
