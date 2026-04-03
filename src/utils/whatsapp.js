import { WHATSAPP_NUMBER, BUSINESS_INFO } from '../config/constants'
import { calculateLinePrice } from './discounts'

// ─── Utilidad pura: genera URL de WhatsApp con el pedido ─────────
// Sin estado propio, sin efectos secundarios. Fácilmente testeable.

/**
 * Sanitiza texto para uso en mensajes de WhatsApp.
 * Elimina caracteres de control y limita la longitud máxima.
 * @param {string} str - Texto a sanitizar
 * @param {number} maxLength - Longitud máxima permitida (default: 200)
 * @returns {string}
 */
function sanitizeText(str, maxLength = 200) {
  if (!str || typeof str !== 'string') return ''
  return str
    // Eliminar caracteres de control (excepto saltos de línea normales)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Eliminar secuencias de escape HTML básicas que podrían ser maliciosas
    .replace(/<[^>]*>/g, '')
    // Truncar a longitud máxima
    .slice(0, maxLength)
    .trim()
}

/**
 * @returns {string} URL de WhatsApp sin pedido (contacto directo)
 */
export function buildWhatsAppContactUrl() {
  const formattedPhone = WHATSAPP_NUMBER.startsWith('52') ? WHATSAPP_NUMBER : `52${WHATSAPP_NUMBER}`
  const emojiHi = '\uD83D\uDC4B'
  const message = `¡Hola! ${emojiHi} Estoy interesad@ en sus productos de maderería y ferretería.\n¿Podrían darme información o ayudarme con algunas dudas?`
  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(message)}`
}

function getSafePhone() {
    return WHATSAPP_NUMBER.startsWith('521') ? WHATSAPP_NUMBER : (WHATSAPP_NUMBER.startsWith('52') ? WHATSAPP_NUMBER : `52${WHATSAPP_NUMBER}`)
}

/**
 * @param {Array<{name: string, quantity: number, price: number}>} cartItems
 * @param {number} total
 * @returns {string} URL de wa.me con el mensaje codificado
 */
export function buildWhatsAppOrderUrl(cartItems, total) {
  const phone = getSafePhone()
  if (!cartItems.length) return `https://wa.me/${phone}`

  const emojiHi = '\uD83D\uDC4B'
  const emojiTag = '\uD83C\uDFF7\uFE0F'
  const emojiThanks = '\uD83D\uDE4F'

  let hasDiscounts = false
  const itemLines = cartItems
    .map((item) => {
      const { total: lineTotal, label, originalTotal } = calculateLinePrice(item, item.quantity)
      
      if (label) hasDiscounts = true
      
      // Sanitizar el nombre del producto antes de incluirlo en el mensaje
      const safeName = sanitizeText(item.name, 100)
      const discountInfo = label ? ` [${sanitizeText(label, 20)}]` : ''
      const priceDisplay = (label && originalTotal > lineTotal)
        ? `~${originalTotal.toFixed(2)}~ *${lineTotal.toFixed(2)}*`
        : `*${lineTotal.toFixed(2)}*`

      return `  • ${item.quantity}x ${safeName}${discountInfo} — $${priceDisplay}`
    })
    .join('\n')

  const businessName = sanitizeText(BUSINESS_INFO.name, 80)

  const messageParts = [
    `¡Hola! ${emojiHi} Quisiera apartar estos productos de *${businessName}* para recoger en tienda:`,
    '',
    itemLines,
    '',
    `*Total esperado: $${total.toFixed(2)} MXN*`,
    ''
  ]

  if (hasDiscounts) {
    messageParts.push(`${emojiTag} _Los descuentos han sido aplicados automáticamente._`)
    messageParts.push('')
  }

  messageParts.push(`¿Me podrían confirmar disponibilidad? Para pasar a pagar y recogerlos. ¡Gracias! ${emojiThanks}`)

  const message = messageParts.join('\n')

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

export function buildWhatsAppOfferUrl(productName, specialPrice) {
  const phone = getSafePhone()
  const emojiHi = '\uD83D\uDC4B'
  const emojiTag = '\uD83C\uDFF7\uFE0F'
  const emojiThanks = '\uD83D\uDE4F'

  // Sanitizar el nombre del producto antes de incluirlo en el mensaje
  const safeName = sanitizeText(productName, 100)

  const message = `¡Hola! ${emojiHi} Vi la oferta de *${safeName}* en su página y me gustaría apartarla al precio especial de *$${specialPrice}*. ${emojiTag} ¿Me podrían dar más detalles? ${emojiThanks}`
  
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}
