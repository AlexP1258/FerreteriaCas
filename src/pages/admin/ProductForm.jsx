import { useState, useEffect, useRef } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { getCloudinaryImageUrl, uploadToCloudinary } from '../../utils/cloudinary'
import { CATEGORIES } from '../../config/constants'
import { formatToLocalDatetime, getCurrentLocalDatetime } from '../../utils/dates'
import { 
  FiX, FiUpload, FiImage, FiInfo, FiTag, 
  FiBox, FiSettings, FiCheckCircle, FiAlertCircle, FiChevronRight, FiClock 
} from 'react-icons/fi'
import imageCompression from 'browser-image-compression'

const CATEGORY_OPTIONS = [CATEGORIES.MADERAS, CATEGORIES.FERRETERIA, CATEGORIES.HERRAMIENTAS]

const DISCOUNT_TYPES = {
  NONE: 'none',
  PERCENTAGE: 'percentage',
  PROMO: 'promo',
  GIFT: 'gift'
}

const EMPTY_FORM = {
  name: '', 
  category: CATEGORIES.MADERAS, 
  price: '', 
  original_price: '',
  discount_label: '', 
  is_offer: false, 
  unit: 'pza', 
  description: '',
  cloudinary_id: '', 
  stock: true, 
  // Descuentos
  has_discount: false,
  discount_type: DISCOUNT_TYPES.NONE,
  discount_value: '',
  promo_buy: '2',
  promo_pay: '1',
  gift_req: '',
  gift_free: '',
  offer_start_date: getCurrentLocalDatetime(),
  offer_end_date: '',
  campaign_id: '',
}

export default function ProductForm({ product, onSave, onCancel }) {
  const isEdit = !!product
  
  const getInitialFormState = () => {
    if (!isEdit) return EMPTY_FORM
    
    // Restauración completa de campos desde la base de datos
    return {
      ...EMPTY_FORM,
      ...product,
      has_discount: !!product.is_offer,
      // Manejo de precio: si es porcentaje, el precio base está en original_price
      price: (product.discount_type === DISCOUNT_TYPES.PERCENTAGE && product.original_price) 
        ? product.original_price 
        : product.price,
      original_price: product.original_price || '',
      discount_type: product.discount_type || DISCOUNT_TYPES.NONE,
      discount_value: product.discount_value || '',
      promo_buy: product.bundle_buy || '2',
      promo_pay: product.bundle_pay || '1',
      gift_req: product.gift_req || '',
      gift_free: product.gift_description || '',
      offer_start_date: formatToLocalDatetime(product.offer_start_date) || getCurrentLocalDatetime(),
      offer_end_date: formatToLocalDatetime(product.offer_end_date) || '',
      campaign_id: product.campaign_id || '',
    }
  }

  const [form,         setForm]         = useState(getInitialFormState())
  const [activeTab,    setActiveTab]    = useState('info') // info | inventory | discount
  const [uploading,    setUploading]    = useState(false)
  const [saving,       setSaving]       = useState(false)
  const [loading,      setLoading]      = useState(false)
  const [campaigns,    setCampaigns]    = useState([])
  const [uploadError,  setUploadError]  = useState(null)
  const [previewUrl,   setPreviewUrl]   = useState(
    product?.cloudinary_id ? getCloudinaryImageUrl(product.cloudinary_id) : null
  )
  const [isDragging,   setIsDragging]   = useState(false)
  
  const fileRef = useRef(null)

  const set = (field, value) => {
    setForm(prev => {
      const newForm = { ...prev, [field]: value }
      // Si se desactiva el descuento, limpiamos los campos relacionados pero mantenemos algunos para volver a activar
      if (field === 'has_discount' && !value) {
        newForm.is_offer = false
        // No limpiamos discount_type aquí para no perder la selección si el admin se equivoca
      }
      return newForm
    })
  }

  const isInfoValid = form.name?.trim().length > 0 && form.category?.length > 0
  const isInventoryValid = parseFloat(form.price) > 0 && form.unit?.length > 0
  const isDiscountValid = !form.has_discount || (form.discount_type !== DISCOUNT_TYPES.NONE)
  const isFormValid = isInfoValid && isInventoryValid && isDiscountValid

  // Generación automática de etiquetas basadas exclusivamente en el tipo de descuento
  useEffect(() => {
    if (!form.has_discount) {
      setForm(prev => ({ ...prev, discount_label: '', is_offer: false }))
      return
    }

    let label = ''
    switch (form.discount_type) {
      case DISCOUNT_TYPES.PERCENTAGE:
        label = form.discount_value ? `-${form.discount_value}%` : 'OFERTA'
        break
      case DISCOUNT_TYPES.PROMO:
        label = (form.promo_buy && form.promo_pay) ? `${form.promo_buy}x${form.promo_pay}` : 'PROMO'
        break
      case DISCOUNT_TYPES.GIFT:
        label = (form.gift_req && form.gift_free) ? `${form.gift_req}+${form.gift_free}` : 'GIFT'
        break
      default:
        label = 'OFERTA'
    }

    setForm(prev => ({ ...prev, discount_label: label, is_offer: true }))
  }, [form.has_discount, form.discount_type, form.discount_value, form.promo_buy, form.promo_pay, form.gift_req, form.gift_free])

  useEffect(() => {
    const fetchCampaigns = async () => {
      setLoading(true)
      const { data, error } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false })
      if (!error) setCampaigns(data)
      setLoading(false)
    }
    fetchCampaigns()
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!isFormValid) return
    setSaving(true)

    let finalPrice = parseFloat(form.price)
    let originalPriceForDB = form.original_price ? parseFloat(form.original_price) : null

    if (form.has_discount) {
      if (form.discount_type === DISCOUNT_TYPES.PERCENTAGE) {
        const perc = parseFloat(form.discount_value || 0)
        if (perc > 0) {
          originalPriceForDB = parseFloat(form.price)
          finalPrice = originalPriceForDB * (1 - perc / 100)
        }
      } 
    } else {
      originalPriceForDB = null
    }

    const payload = {
      name:                form.name.trim(),
      category:            form.category,
      price:               Number(finalPrice.toFixed(2)),
      original_price:      originalPriceForDB ? Number(originalPriceForDB.toFixed(2)) : null,
      discount_label:      form.discount_label || null,
      is_offer:            !!form.has_discount,
      unit:                form.unit.trim(),
      description:         form.description?.trim() || '',
      cloudinary_id:       form.cloudinary_id || null,
      stock:               form.stock,
      discount_type:       form.has_discount ? form.discount_type : DISCOUNT_TYPES.NONE,
      discount_value:      form.has_discount && form.discount_value ? parseFloat(form.discount_value) : null,
      bundle_buy:          (form.has_discount && form.discount_type === DISCOUNT_TYPES.PROMO) ? parseInt(form.promo_buy) : null,
      bundle_pay:          (form.has_discount && form.discount_type === DISCOUNT_TYPES.PROMO) ? parseInt(form.promo_pay) : null,
      gift_req:            (form.has_discount && form.discount_type === DISCOUNT_TYPES.GIFT) ? form.gift_req : null,
      gift_description:    (form.has_discount && form.discount_type === DISCOUNT_TYPES.GIFT) ? form.gift_free : null,
      // Las fechas se convierten automáticamente de local (ISO local de JS) a UTC (toISOString())
      offer_start_date:    form.has_discount && form.offer_start_date ? new Date(form.offer_start_date).toISOString() : null,
      offer_end_date:      (form.has_discount && form.offer_end_date) ? new Date(form.offer_end_date).toISOString() : null,
      campaign_id:         (form.has_discount && form.campaign_id) ? form.campaign_id : null,
    }

    const { error } = isEdit 
      ? await supabase.from('products').update(payload).eq('id', product.id)
      : await supabase.from('products').insert([payload])

    setSaving(false)
    if (!error) onSave()
  }

  const processFile = async (file) => {
    if (!file) return
    
    // Vista previa inmediata del original para UX fluida
    setPreviewUrl(URL.createObjectURL(file))
    setUploading(true)
    setUploadError(null)

    try {
      // 1. Configuración de compresión profesional
      const options = {
        maxSizeMB: 1,           // Objetivo: Máximo 1MB para el original en la nube
        maxWidthOrHeight: 1920, // Resolución max (Full HD) para mantener buena calidad
        useWebWorker: true,     // Usar hilos del navegador para no congelar la UI
      }

      console.log(`[compresión] Tamaño original: ${(file.size / 1024 / 1024).toFixed(2)} MB`)
      const compressedFile = await imageCompression(file, options)
      console.log(`[compresión] Tamaño optimizado: ${(compressedFile.size / 1024 / 1024).toFixed(2)} MB`)

      // 2. Subir el archivo ya optimizado a Cloudinary
      const folder = form.category.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      const publicId = await uploadToCloudinary(compressedFile, `castillejos/products/${folder}`)
      
      set('cloudinary_id', publicId)
    } catch (error) {
      console.error('Error en proceso de imagen:', error)
      setUploadError('Error al optimizar o subir la imagen. Intenta con una más pequeña.')
    } finally { 
      setUploading(false) 
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-0 md:p-6 overflow-hidden">
      <div className="bg-white w-full max-w-4xl h-full md:h-auto md:max-h-[90vh] shadow-2xl flex flex-col md:rounded-xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-wood-950 px-6 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <h2 className="text-white font-display font-medium text-lg tracking-tight">
            {isEdit ? 'Editar Catálogo' : 'Nuevo Producto'}
          </h2>
          <button onClick={onCancel} className="p-2 text-white/40 hover:text-white"><FiX size={24} /></button>
        </div>

        {/* Tabs */}
        <div className="flex bg-sand-50/80 border-b border-sand-100 flex-wrap px-2">
          {[
            { id: 'info',      label: 'Información', icon: FiInfo },
            { id: 'inventory', label: 'Precio & Stock', icon: FiSettings },
            { id: 'discount',  label: 'Descuentos',  icon: FiTag },
          ].map(tab => (
            <button
               key={tab.id}
               onClick={() => setActiveTab(tab.id)}
               className={`relative flex-1 min-w-[100px] flex items-center justify-center gap-2 py-4 px-2 text-[10px] font-black uppercase tracking-widest border-b-2 transition-all ${activeTab === tab.id ? 'border-wood-800 text-wood-800 bg-white/50' : 'border-transparent text-sand-400'}`}
            >
               <tab.icon size={14} /> <span className="hidden sm:inline">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Form Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar bg-white p-6 md:p-10">
          <form id="product-form" onSubmit={handleSubmit} className="space-y-10">
            
            {activeTab === 'info' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="space-y-4">
                  <label className="field-label">Imagen representativa</label>
                  <div onClick={() => fileRef.current?.click()} className="group relative aspect-square border-2 border-dashed rounded-lg bg-sand-50/50 flex items-center justify-center overflow-hidden cursor-pointer">
                    {previewUrl ? <img src={previewUrl} className="w-full h-full object-cover" /> : <FiImage size={40} className="text-sand-300" />}
                    {uploading && <div className="absolute inset-0 bg-wood-950/60 flex items-center justify-center"><div className="w-8 h-8 border-2 border-t-white rounded-full animate-spin" /></div>}
                  </div>
                  <input ref={fileRef} type="file" className="hidden" accept="image/*" onChange={(e) => processFile(e.target.files[0])} />
                  {uploadError && <p className="text-[9px] font-bold text-orange-600 uppercase tracking-tighter mt-2 flex items-center gap-1"><FiAlertCircle size={10} /> {uploadError}</p>}
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="field-label">Nombre del Producto *</label>
                    <input type="text" value={form.name} onChange={(e) => set('name', e.target.value)} className="field-input" required />
                  </div>
                  <div>
                    <label className="field-label">Categoría *</label>
                    <select value={form.category} onChange={(e) => set('category', e.target.value)} className="field-input">
                      {CATEGORY_OPTIONS.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="field-label">Descripción</label>
                    <textarea value={form.description} onChange={(e) => set('description', e.target.value)} className="field-input h-24" />
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'inventory' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 bg-sand-50/60 p-8 rounded-2xl border border-sand-100 shadow-sm">
                {/* Fila 1 */}
                <div className="space-y-4">
                  <label className="field-label">Precio de Venta (MXN *)</label>
                  <div className="relative group flex items-center">
                    <span className="absolute left-4 z-10 text-wood-500 font-bold text-lg select-none transition-colors group-focus-within:text-wood-950">
                      $
                    </span>
                    <input 
                      type="number" 
                      step="0.01" 
                      value={form.price} 
                      onChange={(e) => set('price', e.target.value)} 
                      className="field-input !pl-12 text-xl font-bold bg-white" 
                      placeholder="0.00"
                      required 
                    />
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="field-label">Control de Existencias</label>
                  <label className="flex items-center justify-between p-4 h-[50px] bg-white rounded-lg border border-sand-200 cursor-pointer hover:border-wood-300 hover:bg-sand-50 transition-all">
                    <span className="text-[10px] font-black uppercase tracking-widest text-wood-950">¿Hay existencias?</span>
                    <input type="checkbox" checked={form.stock} onChange={(e) => set('stock', e.target.checked)} className="w-5 h-5 accent-wood-800" />
                  </label>
                </div>

                {/* Fila 2 */}
                <div className="space-y-4">
                  <label className="field-label">Unidad de Medida</label>
                  <select value={form.unit} onChange={(e) => set('unit', e.target.value)} className="field-input bg-white h-[50px]">
                    <option value="pza">Pieza (pza)</option>
                    <option value="m²">Metro Cuadrado (m²)</option>
                    <option value="pie tablar">Pie Tablar (pt)</option>
                    <option value="m³">Metro Cúbico (m³)</option>
                    <option value="kg">Kilogramo (kg)</option>
                    <option value="litro">Litro (l)</option>
                  </select>
                </div>

                <div className="space-y-4">
                  <label className="field-label">Oferta Especial</label>
                  <label className={`flex items-center justify-between p-4 h-[50px] rounded-lg border transition-all cursor-pointer ${form.has_discount ? 'bg-orange-50 border-orange-200 shadow-sm' : 'bg-white border-sand-200 hover:border-orange-300'}`}>
                    <span className="text-[10px] font-black uppercase tracking-widest text-wood-950">¿Activar Descuento?</span>
                    <input type="checkbox" checked={form.has_discount} onChange={(e) => set('has_discount', e.target.checked)} className="w-5 h-5 accent-orange-600" />
                  </label>
                </div>
              </div>
            )}

            {activeTab === 'discount' && (
              !form.has_discount ? (
                <div className="py-20 text-center border-2 border-dashed rounded-xl border-sand-100 flex flex-col items-center">
                   <FiTag size={40} className="text-sand-200 mb-4" />
                   <p className="text-xs font-bold text-sand-400 uppercase tracking-widest">Activa los descuentos en la pestaña anterior</p>
                </div>
              ) : (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 bg-orange-50/50 p-6 rounded-xl border border-orange-100">
                    <div>
                      <label className="field-label">Fecha Inicio</label>
                      <input type="datetime-local" value={form.offer_start_date} onChange={(e) => set('offer_start_date', e.target.value)} className="field-input text-xs" />
                    </div>
                    <div>
                      <label className="field-label font-bold text-orange-800">Fecha Fin (Vigencia)</label>
                      <input type="datetime-local" value={form.offer_end_date} onChange={(e) => set('offer_end_date', e.target.value)} className="field-input text-xs border-orange-200" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-4">
                    {[
                      { id: DISCOUNT_TYPES.PERCENTAGE, icon: '%' },
                      { id: DISCOUNT_TYPES.PROMO, icon: 'x' },
                      { id: DISCOUNT_TYPES.GIFT, icon: '+' }
                    ].map(type => (
                      <button key={type.id} type="button" onClick={() => set('discount_type', type.id)} className={`p-4 border-2 rounded-lg text-xl font-bold transition-all ${form.discount_type === type.id ? 'border-wood-800 bg-white' : 'grayscale bg-sand-50 opacity-60'}`}>
                        {type.icon}
                      </button>
                    ))}
                  </div>

                  <div className="p-8 border border-sand-100 rounded-xl bg-white shadow-sm min-h-[140px] flex items-center">
                    {form.discount_type === DISCOUNT_TYPES.PERCENTAGE && (
                      <div className="w-full flex items-center gap-8">
                        <div className="flex-1">
                          <label className="field-label">Valor del Descuento (%)</label>
                          <input type="number" value={form.discount_value} onChange={(e) => set('discount_value', e.target.value)} className="field-input text-2xl font-black" />
                        </div>
                        <div className="text-right">
                           <p className="text-[10px] font-bold text-sand-400 uppercase mb-1">PVP Sugerido:</p>
                           <p className="text-3xl font-display font-bold text-wood-700">${(form.price * (1 - (parseFloat(form.discount_value || 0)/100))).toFixed(2)}</p>
                        </div>
                      </div>
                    )}
                    {form.discount_type === DISCOUNT_TYPES.PROMO && (
                      <div className="w-full flex items-center justify-center gap-6">
                        <input type="number" value={form.promo_buy} onChange={(e) => set('promo_buy', e.target.value)} className="w-16 text-center field-input text-2xl font-bold" />
                        <span className="font-bold text-sand-300">X</span>
                        <input type="number" value={form.promo_pay} onChange={(e) => set('promo_pay', e.target.value)} className="w-16 text-center field-input text-2xl font-bold text-green-700" />
                        <span className="text-[10px] font-bold uppercase tracking-widest text-sand-400 ml-4">Piezas por pago</span>
                      </div>
                    )}
                    {form.discount_type === DISCOUNT_TYPES.GIFT && (
                      <div className="w-full grid grid-cols-2 gap-4">
                        <input type="text" value={form.gift_req} onChange={(e) => set('gift_req', e.target.value)} className="field-input" placeholder="Condición (ej: 3 piezas)" />
                        <input type="text" value={form.gift_free} onChange={(e) => set('gift_free', e.target.value)} className="field-input border-green-200" placeholder="Regalo (ej: Guantes)" />
                      </div>
                    )}
                    {form.discount_type === DISCOUNT_TYPES.NONE && <p className="text-sand-300 italic text-sm mx-auto">Selecciona un beneficio</p>}
                  </div>

                  <div className="bg-sand-50 p-6 border rounded-xl">
                    <label className="field-label font-bold text-wood-950">Vincular a Campaña Global</label>
                    <select value={form.campaign_id} onChange={(e) => set('campaign_id', e.target.value)} className="field-input bg-white">
                       <option value="">Ninguna</option>
                       {campaigns.map(c => (
                         <option key={c.id} value={c.id}>
                           {c.title} {c.is_active ? '(Activa)' : '(Borrador)'}
                         </option>
                       ))}
                    </select>
                  </div>
                </div>
              )
            )}
          </form>
        </div>

        {/* Footer */}
        <div className="bg-sand-50 px-6 py-6 border-t border-sand-200 flex items-center justify-between">
          <button onClick={onCancel} className="text-[10px] font-black uppercase text-sand-400">Cancelar</button>
          <button form="product-form" type="submit" disabled={!isFormValid || saving} className="bg-wood-950 text-white px-10 py-4 text-[11px] font-black uppercase tracking-widest rounded-none md:rounded-lg disabled:opacity-50">
            {saving ? 'Guardando...' : isEdit ? 'Actualizar Producto' : 'Crear Producto'}
          </button>
        </div>
      </div>

      <style>{`
        .field-label { display: block; font-size: 9px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.15em; color: #8c7a66; margin-bottom: 10px; }
        .field-input { width: 100%; border: 1px solid #e8dece; background: #fafafa; padding: 10px 14px; border-radius: 6px; font-size: 13px; outline: none; transition: all 0.2s; }
        .field-input:focus { border-color: #54381d; background: #fff; }
        .custom-scrollbar::-webkit-scrollbar { width: 6px; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: #d4c7b5; border-radius: 10px; }
      `}</style>
    </div>
  )
}
