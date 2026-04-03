import { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import { isDiscountActive } from '../utils/discounts'
import { CATEGORIES } from '../config/constants'

const ProductsContext = createContext()

const ITEMS_PER_PAGE = 12 // Aumentado un poco para mejor grid

export function ProductsProvider({ children }) {
  const [products,       setProducts]       = useState([])
  const [campaigns,      setCampaigns]      = useState([])
  const [loading,        setLoading]        = useState(true)
  const [loadingMore,    setLoadingMore]    = useState(false)
  const [error,          setError]          = useState(null)
  
  // Filtros
  const [searchQuery,    setSearchQuery]    = useState('')
  const [activeCategory, setActiveCategory] = useState(CATEGORIES.ALL)
  const [showOffersOnly, setShowOffersOnly] = useState(false)
  
  // Paginación
  const [currentPage,    setCurrentPage]    = useState(1)
  const [totalCount,     setTotalCount]     = useState(0)
  const [hasMore,        setHasMore]        = useState(false)
  
  // Productos de la campaña activa (separados del catálogo paginado)
  const [campaignProducts, setCampaignProducts] = useState([])

  // Conteos por categoría (Caché ligera)
  const [categoryCounts, setCategoryCounts] = useState({
    [CATEGORIES.ALL]: 0,
    [CATEGORIES.MADERAS]: 0,
    [CATEGORIES.FERRETERIA]: 0,
    [CATEGORIES.HERRAMIENTAS]: 0,
  })

  const [tick, setTick] = useState(new Date())

  // ── Temporizador para actualizaciones en tiempo real ──
  useEffect(() => {
    const interval = setInterval(() => setTick(new Date()), 30000) // 30s es suficiente
    return () => clearInterval(interval)
  }, [])

  // ── Función para obtener conteos globales de categorías ──
  // Se ejecuta una vez al inicio o cuando cambian los productos (opcional)
  const fetchCategoryCounts = useCallback(async () => {
    try {
      // Optamos por una selección ligera solo de la columna category
      const { data, error } = await supabase.from('products').select('category')
      if (error) throw error

      const counts = {
        [CATEGORIES.ALL]: data.length,
        [CATEGORIES.MADERAS]: data.filter(p => p.category === CATEGORIES.MADERAS).length,
        [CATEGORIES.FERRETERIA]: data.filter(p => p.category === CATEGORIES.FERRETERIA).length,
        [CATEGORIES.HERRAMIENTAS]: data.filter(p => p.category === CATEGORIES.HERRAMIENTAS).length,
      }
      setCategoryCounts(counts)
    } catch (err) {
      console.error('[ProductsContext] Error fetching counts:', err)
    }
  }, [])

  // ── Función Principal de Búsqueda y Paginación ──
  const fetchProducts = useCallback(async (page = 1, append = false) => {
    if (append) setLoadingMore(true)
    else setLoading(true)
    
    setError(null)

    try {
      let query = supabase
        .from('products')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })

      // Aplicar Filtro de Categoría
      if (activeCategory !== CATEGORIES.ALL) {
        query = query.eq('category', activeCategory)
      }

      // Aplicar Búsqueda (ilike para case-insensitive)
      if (searchQuery.trim()) {
        const search = `%${searchQuery.trim()}%`
        query = query.or(`name.ilike.${search},description.ilike.${search}`)
      }

      // Aplicar Filtro de Ofertas (Vigencia)
      if (showOffersOnly) {
        const nowIso = tick.toISOString()
        query = query
          .eq('is_offer', true)
          .or(`offer_start_date.lte.${nowIso},offer_start_date.is.null`)
          .or(`offer_end_date.gt.${nowIso},offer_end_date.is.null`)
      }

      // Paginación (Range es inclusive)
      const from = (page - 1) * ITEMS_PER_PAGE
      const to = from + ITEMS_PER_PAGE - 1
      query = query.range(from, to)

      const { data, error, count } = await query

      if (error) throw error

      if (append) {
        setProducts(prev => [...prev, ...(data ?? [])])
      } else {
        setProducts(data ?? [])
      }

      setTotalCount(count || 0)
      setHasMore((data?.length || 0) === ITEMS_PER_PAGE && (from + ITEMS_PER_PAGE) < count)
      
    } catch (err) {
      console.error('[ProductsContext] Fetch error:', err)
      setError(err.message)
    } finally {
      setLoading(false)
      setLoadingMore(false)
    }
  }, [activeCategory, searchQuery, showOffersOnly]) // Eliminado 'tick' de aquí

  // ── Efecto: Reset cuando cambian filtros ──
  useEffect(() => {
    setCurrentPage(1)
    fetchProducts(1, false)
    fetchCategoryCounts() // Refrescar conteos al cambiar algo
  }, [activeCategory, searchQuery, showOffersOnly, fetchProducts, fetchCategoryCounts])

  // ── Mapeo dinámico del catálogo para reflejar expiración de ofertas en tiempo real ──
  const displayProducts = useMemo(() => {
    return products.map(p => ({
      ...p,
      is_offer_active: isDiscountActive(p, tick)
    }))
  }, [products, tick])

  // ── Efecto: Cargar Campañas (Una sola vez) ──
  useEffect(() => {
    async function fetchCampaigns() {
      const { data } = await supabase
        .from('campaigns')
        .select('*')
        .eq('is_active', true)
        .order('end_date', { ascending: true })
      setCampaigns(data || [])
    }
    fetchCampaigns()
  }, [])

  // Campaña activa calculada
  const activeCampaign = useMemo(() => {
    return campaigns.find(c => {
      const start = c.start_date ? new Date(c.start_date) : null
      const end = c.end_date ? new Date(c.end_date) : null
      return (!start || start <= tick) && (!end || end > tick)
    })
  }, [campaigns, tick])

  // ── Efecto: Cargar Productos de la Campaña Activa ──
  useEffect(() => {
    if (!activeCampaign?.id) {
        setCampaignProducts([])
        return
    }

    async function fetchCampaignProducts() {
        // Obtenemos todos los productos vinculados, independientemente de la fecha exacta
        // La vigencia fina la manejaremos con el tick en el mapeo local
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .eq('campaign_id', activeCampaign.id)
            .eq('is_offer', true)
            .order('created_at', { ascending: false })

        if (error) {
            console.error('[ProductsContext] Error fetching campaign products:', error)
            setCampaignProducts([])
            return
        }

        setCampaignProducts(data || [])
    }
    fetchCampaignProducts()
  }, [activeCampaign?.id]) // Eliminado 'tick' de aquí para evitar re-fetch constante

  // ── Mapeo local de productos con vigencia real basada en tick ──
  const activeCampaignProducts = useMemo(() => {
    return campaignProducts
      .map(p => ({
        ...p,
        is_offer_active: isDiscountActive(p, tick)
      }))
      .filter(p => p.is_offer_active) // Solo mostrar los que están vigentes este segundo/minuto
  }, [campaignProducts, tick])

  // ── Manejadores de Paginación ──
  const loadMore = () => {
    if (!loading && !loadingMore && hasMore) {
      const nextPage = currentPage + 1
      setCurrentPage(nextPage)
      fetchProducts(nextPage, true)
    }
  }

  const goToPage = (page) => {
    setCurrentPage(page)
    fetchProducts(page, false)
  }

  const resetFilters = () => {
    setSearchQuery('')
    setActiveCategory(CATEGORIES.ALL)
    setShowOffersOnly(false)
    setCurrentPage(1)
  }

  const value = {
    products: displayProducts, campaignProducts: activeCampaignProducts, loading, loadingMore, error,
    searchQuery, setSearchQuery,
    activeCategory, setActiveCategory,
    showOffersOnly, setShowOffersOnly,
    categoryCounts, totalCount,
    currentPage, hasMore, totalPages: Math.ceil(totalCount / ITEMS_PER_PAGE),
    loadMore, goToPage, resetFilters,
    activeCampaign, tick
  }


  return (
    <ProductsContext.Provider value={value}>
      {children}
    </ProductsContext.Provider>
  )
}

export const useProducts = () => {
  const context = useContext(ProductsContext)
  if (!context) throw new Error('useProducts must be used within ProductsProvider')
  return context
}

