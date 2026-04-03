import { useProducts as useGlobalProducts } from '../context/ProductsContext'

/**
 * Redirige useProducts al contexto global para que todos los componentes
 * compartan el mismo estado de carga, filtros y búsqueda.
 */
export function useProducts() {
  return useGlobalProducts()
}
