/**
 * Convierte un objeto Date o string ISO a formato 'YYYY-MM-DDTHH:mm'
 * respetando la zona horaria local para que sea compatible con <input type="datetime-local">.
 */
export const formatToLocalDatetime = (date) => {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  
  // Usamos el offset para ajustar la fecha UTC a local antes de hacer el slice
  const offset = d.getTimezoneOffset() * 60000
  const localDate = new Date(d.getTime() - offset)
  return localDate.toISOString().slice(0, 16)
}

/**
 * Obtiene la fecha y hora actual en formato compatible con datetime-local.
 */
export const getCurrentLocalDatetime = () => {
  return formatToLocalDatetime(new Date())
}
