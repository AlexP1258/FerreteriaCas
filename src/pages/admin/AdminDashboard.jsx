import { useState, useEffect } from 'react'
import { isDiscountActive, getEffectivePrice } from '../../utils/discounts'
import { supabase } from '../../lib/supabaseClient'
import { getCloudinaryImageUrl } from '../../utils/cloudinary'
import { useAuth } from '../../context/AuthContext'
import ProductForm from './ProductForm'
import CampaignForm from './CampaignForm'
import {
  FiPlus, FiEdit2, FiTrash2, FiLogOut, FiPackage,
  FiAlertCircle, FiRefreshCw, FiCheckCircle, FiTag, FiClock, FiActivity,
  FiChevronLeft, FiChevronRight
} from 'react-icons/fi'

// ─── AdminDashboard ───────────────────────────────────────────────
export default function AdminDashboard() {
  const { user, signOut } = useAuth()
  const [activeTab,    setActiveTab]    = useState('products') // 'products' | 'campaigns'
  const [products,     setProducts]     = useState([])
  const [campaigns,    setCampaigns]    = useState([])
  const [loading,      setLoading]      = useState(true)
  const [error,        setError]        = useState(null)
  
  // Paginación
  const ITEMS_PER_PAGE = 15
  const [currentPage,    setCurrentPage]    = useState(1)
  const [totalCount,     setTotalCount]     = useState(0)
  
  // Product state
  const [formMode,     setFormMode]     = useState(null)   // 'create' | 'edit' | null
  const [editProduct,  setEditProduct]  = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  
  // Campaign state
  const [campaignFormMode, setCampaignFormMode] = useState(null) // 'create' | 'edit' | null
  const [editCampaign,     setEditCampaign]     = useState(null)
  const [deleteCampaignTarget, setDeleteCampaignTarget] = useState(null)

  const [deleting,     setDeleting]     = useState(false)
  const [toast,        setToast]        = useState(null)

  const showToast = (message, type = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 3000)
  }

  useEffect(() => {
    const runCleanup = async () => {
        try {
            await supabase.rpc('cleanup_expired_discounts')
        } catch (err) {
            console.error('Error in cleanup routine:', err)
        }
    }
    runCleanup()
  }, [])

  const fetchProducts = async (page = 1) => {
    setLoading(true)
    setError(null)
    
    const from = (page - 1) * ITEMS_PER_PAGE
    const to = from + ITEMS_PER_PAGE - 1

    const { data, error: err, count } = await supabase
      .from('products')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (err) setError(err.message)
    else {
      setProducts(data ?? [])
      setTotalCount(count || 0)
      setCurrentPage(page)
    }
    setLoading(false)
  }

  const fetchCampaigns = async () => {
    setLoading(true)
    setError(null)
    const { data, error: err } = await supabase
      .from('campaigns')
      .select('*')
      .order('created_at', { ascending: false })
    if (err) setError(err.message)
    else setCampaigns(data ?? [])
    setLoading(false)
  }

  useEffect(() => { 
    if (activeTab === 'products') fetchProducts(1) 
    else fetchCampaigns()
  }, [activeTab])

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const { error: err } = await supabase.from('products').delete().eq('id', deleteTarget.id)
    if (err) {
      showToast('Error al eliminar el producto.', 'error')
    } else {
      showToast(`"${deleteTarget.name}" eliminado correctamente.`)
      // Si eliminamos el último elemento de la página, retroceder una página
      const newPage = (products.length === 1 && currentPage > 1) ? currentPage - 1 : currentPage
      await fetchProducts(newPage)
    }
    setDeleteTarget(null)
    setDeleting(false)
  }

  const handleDeleteCampaign = async () => {
    if (!deleteCampaignTarget) return
    setDeleting(true)
    const { error: err } = await supabase.from('campaigns').delete().eq('id', deleteCampaignTarget.id)
    if (err) {
      showToast('Error al eliminar la campaña. Asegúrate de que no tenga productos asociados.', 'error')
    } else {
      showToast(`"${deleteCampaignTarget.title}" eliminada correctamente.`)
      await fetchCampaigns()
    }
    setDeleteCampaignTarget(null)
    setDeleting(false)
  }

  const openCreate = () => { setEditProduct(null); setFormMode('create') }
  const openEdit   = (p)  => { setEditProduct(p);   setFormMode('edit') }
  const closeForm  = ()   => { setFormMode(null); setEditProduct(null) }

  const openCreateCampaign = () => { setEditCampaign(null); setCampaignFormMode('create') }
  const openEditCampaign   = (c)  => { setEditCampaign(c);   setCampaignFormMode('edit') }
  const closeCampaignForm  = ()   => { setCampaignFormMode(null); setEditCampaign(null) }

  const onSaved = async () => {
    closeForm()
    showToast(formMode === 'create' ? 'Producto creado exitosamente.' : 'Producto actualizado.')
    await fetchProducts(formMode === 'create' ? 1 : currentPage)
  }

  const onCampaignSaved = async () => {
    closeCampaignForm()
    showToast(campaignFormMode === 'create' ? 'Campaña creada exitosamente.' : 'Campaña actualizada.')
    await fetchCampaigns()
  }

  return (
    <div className="min-h-screen bg-sand-50">

      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 flex items-center gap-3 px-5 py-4 shadow-2xl text-white text-xs font-bold uppercase tracking-widest
          ${toast.type === 'error' ? 'bg-red-600' : 'bg-wood-800'}`}>
          {toast.type === 'error'
            ? <FiAlertCircle size={16} />
            : <FiCheckCircle size={16} />}
          {toast.message}
        </div>
      )}

      {/* Header */}
      <header className="bg-wood-950 px-6 lg:px-12 py-5 flex items-center justify-between border-b border-wood-800 shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 bg-wood-400 flex items-center justify-center">
            <FiPackage className="text-wood-950" size={16} />
          </div>
          <div>
            <h1 className="text-white font-display font-medium text-lg leading-none">Panel Admin</h1>
            <p className="text-wood-500 text-[9px] uppercase tracking-widest mt-0.5">Maderería Castillejos</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-wood-500 text-[10px] tracking-wide hidden sm:block">{user?.email}</span>
          <button
            onClick={signOut}
            className="flex items-center gap-2 text-wood-400 hover:text-white transition-colors text-xs uppercase tracking-widest font-bold"
          >
            <FiLogOut size={16} /> Salir
          </button>
        </div>
      </header>

      {/* Tabs Navigation */}
      <nav className="bg-white border-b border-sand-100 px-6 lg:px-12 flex items-center gap-8 shrink-0">
        <button 
          onClick={() => setActiveTab('products')}
          className={`flex items-center gap-2 py-5 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activeTab === 'products' ? 'border-wood-800 text-wood-950' : 'border-transparent text-sand-400 hover:text-sand-600'}`}
        >
          <FiPackage size={14} /> Catálogo
        </button>
        <button 
          onClick={() => setActiveTab('campaigns')}
          className={`flex items-center gap-2 py-5 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activeTab === 'campaigns' ? 'border-wood-800 text-wood-950' : 'border-transparent text-sand-400 hover:text-sand-600'}`}
        >
          <FiTag size={14} /> Campañas & Banner
        </button>
      </nav>

      {/* Contenido principal */}
      <main className="max-w-7xl mx-auto px-6 lg:px-12 py-12">

        {/* ─── TAB: PRODUCTOS ─── */}
        {activeTab === 'products' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-display font-medium text-wood-950">Catálogo de Productos</h2>
                <p className="text-sand-500 text-sm mt-1">
                  {loading ? '...' : `${totalCount} productos registrados`}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={fetchProducts}
                  className="p-3 border border-sand-200 text-wood-400 hover:text-wood-950 hover:border-wood-950 transition-all"
                >
                  <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                </button>
                <button
                  onClick={openCreate}
                  className="flex items-center gap-3 bg-wood-950 text-white px-6 py-3 hover:bg-wood-800 transition-all text-xs font-bold uppercase tracking-widest"
                >
                  <FiPlus size={16} /> Nuevo Producto
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 px-6 py-4 text-red-700 text-sm flex items-center gap-3 mb-8">
                <FiAlertCircle /> {error}
              </div>
            )}

            <div className="bg-white border border-sand-100 overflow-hidden shadow-sm">
              {loading && products.length === 0 ? (
                <div className="p-12 flex items-center justify-center">
                  <div className="w-8 h-8 border-2 border-sand-200 border-t-wood-800 rounded-full animate-spin" />
                </div>
              ) : products.length === 0 ? (
                <div className="p-12 text-center text-sand-400">
                  <FiPackage size={32} className="mx-auto mb-4 opacity-30" />
                  <p className="text-sm">No hay productos. Crea el primero.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-sand-50 border-b border-sand-100">
                      <tr>
                        <th className="text-left px-6 py-4 text-[10px] font-black uppercase tracking-widest text-sand-400">Producto</th>
                        <th className="text-left px-6 py-4 text-[10px] font-black uppercase tracking-widest text-sand-400 hidden md:table-cell">Categoría</th>
                        <th className="text-left px-6 py-4 text-[10px] font-black uppercase tracking-widest text-sand-400">Precio</th>
                        <th className="text-center px-6 py-4 text-[10px] font-black uppercase tracking-widest text-sand-400 hidden lg:table-cell">Oferta</th>
                        <th className="text-center px-6 py-4 text-[10px] font-black uppercase tracking-widest text-sand-400 hidden lg:table-cell">Stock</th>
                        <th className="text-right px-6 py-4 text-[10px] font-black uppercase tracking-widest text-sand-400">Acciones</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand-50">
                      {products.map((product) => (
                        <tr key={product.id} className="hover:bg-sand-50/50 transition-colors group">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-4">
                              <div className="w-12 h-12 bg-sand-100 overflow-hidden flex-shrink-0">
                                <img
                                  src={getCloudinaryImageUrl(product.cloudinary_id, { width: 96, height: 96 })}
                                  alt={product.name}
                                  className="w-full h-full object-cover"
                                  onError={(e) => { e.target.style.display = 'none' }}
                                />
                              </div>
                              <span className="font-medium text-wood-950 line-clamp-1">{product.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-sand-500 hidden md:table-cell">{product.category}</td>
                          <td className="px-6 py-4">
                            <div className="flex flex-col">
                              <span className={`font-bold ${isDiscountActive(product) ? 'text-orange-600' : 'text-wood-800'}`}>
                                ${getEffectivePrice(product).toFixed(2)}
                              </span>
                              {isDiscountActive(product) && product.original_price && (
                                <span className="text-[10px] text-sand-400 line-through">${product.original_price}</span>
                              )}
                            </div>
                          </td>
                          <td className="px-6 py-4 text-center hidden lg:table-cell">
                            <FiCheckCircle className={isDiscountActive(product) ? 'text-orange-500' : 'text-sand-200'} size={18} />
                          </td>
                          <td className="px-6 py-4 text-center hidden lg:table-cell">
                            <span className={`inline-block w-2 h-2 rounded-full ${product.stock ? 'bg-green-400' : 'bg-red-400'}`} />
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                onClick={() => openEdit(product)}
                                className="p-2 text-wood-400 hover:text-wood-950 hover:bg-wood-50 transition-all"
                              >
                                <FiEdit2 size={15} />
                              </button>
                              <button
                                onClick={() => setDeleteTarget(product)}
                                className="p-2 text-sand-400 hover:text-red-600 hover:bg-red-50 transition-all"
                              >
                                <FiTrash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Paginación */}
              {!loading && products.length > 0 && Math.ceil(totalCount / ITEMS_PER_PAGE) > 1 && (
                <div className="px-6 py-4 bg-sand-50 border-t border-sand-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-[10px] font-black uppercase tracking-widest text-sand-400">
                    Mostrando {((currentPage - 1) * ITEMS_PER_PAGE) + 1} - {Math.min(currentPage * ITEMS_PER_PAGE, totalCount)} de {totalCount} productos
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => fetchProducts(currentPage - 1)}
                      disabled={currentPage === 1 || loading}
                      className="p-2 border border-sand-200 text-wood-400 hover:text-wood-950 hover:border-wood-950 disabled:opacity-30 disabled:hover:border-sand-200 transition-all"
                    >
                      <FiChevronLeft size={16} />
                    </button>
                    
                    <div className="flex items-center gap-1">
                      {[...Array(Math.ceil(totalCount / ITEMS_PER_PAGE))].map((_, i) => {
                        const pageNum = i + 1
                        const isCurrent = pageNum === currentPage
                        // Mostrar solo páginas cercanas o extremos si hay muchas
                        const totalPages = Math.ceil(totalCount / ITEMS_PER_PAGE)
                        if (totalPages > 5 && pageNum !== 1 && pageNum !== totalPages && Math.abs(pageNum - currentPage) > 1) {
                            if (Math.abs(pageNum - currentPage) === 2) return <span key={pageNum} className="px-1 text-sand-300">...</span>
                            return null
                        }

                        return (
                          <button
                            key={pageNum}
                            onClick={() => fetchProducts(pageNum)}
                            className={`w-8 h-8 text-[10px] font-bold tracking-widest transition-all
                              ${isCurrent 
                                ? 'bg-wood-950 text-white' 
                                : 'bg-white text-wood-400 border border-sand-100 hover:bg-sand-50 hover:text-wood-600'
                              }`}
                          >
                            {pageNum}
                          </button>
                        )
                      })}
                    </div>

                    <button
                      onClick={() => fetchProducts(currentPage + 1)}
                      disabled={currentPage === Math.ceil(totalCount / ITEMS_PER_PAGE) || loading}
                      className="p-2 border border-sand-200 text-wood-400 hover:text-wood-950 hover:border-wood-950 disabled:opacity-30 disabled:hover:border-sand-200 transition-all"
                    >
                      <FiChevronRight size={16} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ─── TAB: CAMPAÑAS ─── */}
        {activeTab === 'campaigns' && (
          <div className="animate-in fade-in slide-in-from-bottom-2 duration-300">
            <div className="flex items-center justify-between mb-8">
              <div>
                <h2 className="text-2xl font-display font-medium text-wood-950">Gestión de Campañas</h2>
                <p className="text-sand-500 text-sm mt-1">{loading ? '...' : `${campaigns.length} campañas configuradas`}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={fetchCampaigns}
                  className="p-3 border border-sand-200 text-wood-400 hover:text-wood-950 hover:border-wood-950 transition-all"
                >
                  <FiRefreshCw size={16} className={loading ? 'animate-spin' : ''} />
                </button>
                <button
                  onClick={openCreateCampaign}
                  className="flex items-center gap-3 bg-wood-950 text-white px-6 py-3 hover:bg-wood-800 transition-all text-xs font-bold uppercase tracking-widest"
                >
                  <FiPlus size={16} /> Nueva Campaña
                </button>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 px-6 py-4 text-red-700 text-sm flex items-center gap-3 mb-8">
                <FiAlertCircle /> {error}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
               {campaigns.length === 0 && !loading ? (
                  <div className="col-span-full py-20 text-center bg-white border border-sand-100">
                     <FiTag size={40} className="mx-auto mb-4 text-sand-200" />
                     <p className="text-sand-400 text-sm">No hay campañas registradas.</p>
                  </div>
               ) : campaigns.map(c => (
                  <div key={c.id} className={`bg-white border p-6 flex flex-col justify-between group transition-all hover:shadow-xl ${c.is_active ? 'border-green-100 ring-1 ring-green-500/10 shadow-lg' : 'border-sand-100 grayscale-[0.8] opacity-80'}`}>
                     <div>
                        <div className="flex items-center justify-between mb-4">
                           <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-widest ${c.is_active ? 'bg-green-100 text-green-700' : 'bg-sand-100 text-sand-400'}`}>
                              {c.is_active ? 'Activa' : 'Inactiva'}
                           </span>
                           <div className="flex items-center gap-1.5 text-sand-300">
                              <FiClock size={12} />
                              <span className="text-[9px] font-bold">
                                {c.end_date ? new Date(c.end_date).toLocaleDateString() : 'Sin exp.'}
                              </span>
                           </div>
                        </div>
                        <h3 className="font-display font-bold text-wood-950 text-lg mb-2 line-clamp-1">{c.title}</h3>
                        <p className="text-xs text-sand-500 line-clamp-2 leading-relaxed mb-6">{c.description || 'Sin descripción'}</p>
                     </div>

                     <div className="pt-6 border-t border-sand-50 flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-widest text-wood-800">
                           {products.filter(p => p.campaign_id === c.id && p.is_offer).length} activos
                        </span>
                        <div className="flex gap-2">
                           <button 
                             onClick={() => openEditCampaign(c)}
                             className="p-2 text-wood-600 border border-sand-100 hover:bg-wood-50 transition-all rounded"
                           >
                             <FiEdit2 size={14} />
                           </button>
                           <button 
                             onClick={() => setDeleteCampaignTarget(c)}
                             className="p-2 text-red-400 border border-red-50 hover:bg-red-50 transition-all rounded"
                           >
                             <FiTrash2 size={14} />
                           </button>
                        </div>
                     </div>
                  </div>
               ))}
            </div>
          </div>
        )}
      </main>

      {/* Modals: Forms */}
      {formMode && (
        <ProductForm
          product={editProduct}
          onSave={onSaved}
          onCancel={closeForm}
        />
      )}

      {campaignFormMode && (
        <CampaignForm
          campaign={editCampaign}
          onSave={onCampaignSaved}
          onCancel={closeCampaignForm}
        />
      )}

      {/* Modal: Confirmar eliminación Producto */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-6">
          <div className="bg-white max-w-sm w-full p-8 shadow-2xl">
            <h3 className="font-display font-medium text-xl text-wood-950 mb-3">¿Eliminar producto?</h3>
            <p className="text-sand-500 text-sm mb-8">
              Se eliminará <strong className="text-wood-800">"{deleteTarget.name}"</strong> permanentemente.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteTarget(null)} disabled={deleting} className="flex-1 px-4 py-3 border border-sand-200 text-wood-600 text-xs font-bold uppercase tracking-widest hover:bg-sand-50 transition-all">
                Cancelar
              </button>
              <button onClick={handleDelete} disabled={deleting} className="flex-1 px-4 py-3 bg-red-600 text-white text-xs font-bold uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {deleting && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmar eliminación Campaña */}
      {deleteCampaignTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-6">
          <div className="bg-white max-w-sm w-full p-8 shadow-2xl">
            <h3 className="font-display font-medium text-xl text-wood-950 mb-3">¿Eliminar campaña?</h3>
            <p className="text-sand-500 text-sm mb-8">
              Se eliminará <strong className="text-wood-800">"{deleteCampaignTarget.title}"</strong>. Los productos asociados volverán a "Sin Campaña".
            </p>
            <div className="flex gap-3">
              <button onClick={() => setDeleteCampaignTarget(null)} disabled={deleting} className="flex-1 px-4 py-3 border border-sand-200 text-wood-600 text-xs font-bold uppercase tracking-widest hover:bg-sand-50 transition-all">
                Cancelar
              </button>
              <button onClick={handleDeleteCampaign} disabled={deleting} className="flex-1 px-4 py-3 bg-red-600 text-white text-xs font-bold uppercase tracking-widest hover:bg-red-700 transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                {deleting && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                {deleting ? 'Eliminando...' : 'Eliminar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
