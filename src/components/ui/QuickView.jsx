import { useEffect } from 'react'
import { FiX, FiShoppingCart, FiInfo, FiLayers } from 'react-icons/fi'
import { useCartContext } from '../../context/CartContext'
import toast from 'react-hot-toast'
import { DISCOUNT_TYPES, getDiscountBadge } from '../../utils/discounts'
import ProductGallery from '../product/ProductGallery'

export default function QuickView({ product, isOpen, onClose }) {
  const { addItem } = useCartContext()
  
  // Bloquear scroll del body cuando el modal está abierto
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }
    return () => { document.body.style.overflow = 'unset' }
  }, [isOpen])

  if (!isOpen) return null

  const handleAddToCart = () => {
    addItem(product)
    toast.success(`${product.name} añadido`, {
        style: { 
          borderRadius: '0px', 
          background: '#1f140a', 
          color: '#fff',
          fontSize: '11px',
          letterSpacing: '2px',
          textTransform: 'uppercase',
          border: '1px solid #54381d'
        },
        iconTheme: { primary: '#e6d2b5', secondary: '#1f140a' }
      })
    onClose()
  }

  const discountBadge = getDiscountBadge(product)

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 lg:p-12 overflow-hidden">
      {/* Overlay Minimalista */}
      <div 
        className="fixed inset-0 bg-wood-950/90 backdrop-blur-md animate-fade-in transition-all duration-500"
        onClick={onClose}
      />
      
      {/* Modal Container: Altura máxima controlada */}
      <div className="relative w-full max-w-5xl bg-white shadow-[0_30px_100px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col md:flex-row animate-slide-up max-h-[90vh] lg:max-h-[80vh]">
        
        {/* Botón de cierre flotante premium */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-50 w-10 h-10 bg-white/80 backdrop-blur-md flex items-center justify-center border border-sand-100 hover:bg-wood-900 hover:text-white transition-all duration-300 rounded-full shadow-lg"
          aria-label="Cerrar detalle"
        >
          <FiX size={20} />
        </button>

        {/* Sección de Imagen: Enfoque visual total con Galería */}
        <div className="md:w-1/2 bg-sand-50 relative overflow-hidden group">
          <ProductGallery 
            images={product.cloudinary_id} 
            alt={product.name}
          />
          
          {/* Badge de Descuento Dinámico sobre imagen */}
          {product.is_offer_active && (
             <div className="absolute top-6 left-6 animate-in zoom-in duration-500">
                <span className={`flex items-center gap-2 px-5 py-2.5 text-[11px] font-black uppercase tracking-[0.2em] text-white shadow-2xl skew-x-[-12deg]
                  ${product.discount_type === DISCOUNT_TYPES.GIFT ? 'bg-green-600' : 'bg-orange-600'}
                `}>
                   <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                   {discountBadge}
                </span>
             </div>
          )}

          {/* Badge de Categoría flotante sobre imagen */}
          <div className="absolute bottom-6 left-6 animate-in slide-in-from-left-4 duration-700">
             <span className="flex items-center gap-2 bg-white/90 backdrop-blur-sm px-4 py-2 text-[10px] font-black uppercase tracking-[0.2em] text-wood-900 shadow-xl border border-sand-100 translate-skew-x-[-10deg]">
                <FiLayers size={14} className="text-wood-400" />
                {product.category}
             </span>
          </div>
        </div>

        {/* Sección de Detalles: Estructura fija con scroll solo en descripción */}
        <div className="md:w-1/2 flex flex-col bg-white">
          
          {/* Header Fijo: Título y Precio */}
          <div className="p-8 lg:p-16 pb-6 border-b border-sand-50">
            <h2 className="text-3xl lg:text-4xl font-display font-medium text-wood-950 leading-tight mb-4">
              {product.name}
            </h2>
            <div className="flex items-baseline gap-3">
              <div className="flex flex-col">
                {product.is_offer_active && product.original_price && (
                  <div className="flex items-center gap-3 mb-1">
                    <span className="text-sm text-sand-400 line-through font-bold">
                      ${Number(product.original_price).toFixed(2)}
                    </span>
                    <span className="bg-orange-100 text-orange-700 text-[9px] font-black px-2 py-0.5 uppercase tracking-tighter rounded">
                      ¡Ahorras ${(Number(product.original_price) - Number(product.price)).toFixed(2)}!
                    </span>
                  </div>
                )}
                <p className="text-4xl font-display font-bold text-wood-800">
                  ${Number(product.price).toFixed(2)}
                  <span className="text-[10px] text-sand-400 uppercase tracking-[0.2em] ml-2 font-black">MXN / {product.unit || 'pza'}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Área Scrolleable: Solo Descripción */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-8 lg:p-16 pt-0 lg:pt-0 space-y-6">
            
            {/* Caja de Beneficio Extra (Solo para Bundles o Regalos) */}
            {product.is_offer_active && (product.discount_type === DISCOUNT_TYPES.PROMO || product.discount_type === DISCOUNT_TYPES.GIFT) && (
              <div className={`mt-8 p-6 border-l-4 shadow-sm animate-in slide-in-from-right-4 duration-500
                ${product.discount_type === DISCOUNT_TYPES.GIFT ? 'bg-green-50 border-green-500' : 'bg-orange-50 border-orange-500'}
              `}>
                <p className={`text-[10px] font-black uppercase tracking-widest mb-1
                  ${product.discount_type === DISCOUNT_TYPES.GIFT ? 'text-green-800' : 'text-orange-800'}
                `}>
                  {product.discount_type === DISCOUNT_TYPES.GIFT ? 'Beneficio por Volumen:' : 'Promoción de Temporada:'}
                </p>
                <p className="text-lg font-display font-bold text-wood-900 uppercase leading-tight">
                  {product.discount_type === DISCOUNT_TYPES.GIFT 
                    ? `Compra ${product.gift_req || 'este producto'} y recibe ${product.gift_description} gratis`
                    : `Llévate ${product.bundle_buy} unidades y paga solo ${product.bundle_pay}`
                  }
                </p>
              </div>
            )}

            <div className="space-y-6 pt-8">
              <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-wood-400 mb-2">
                 <FiInfo size={16} />
                 Especificaciones Técnicas
              </div>
              <div className="prose prose-sm max-w-none">
                 <p className="text-wood-900/70 font-light leading-relaxed text-base italic border-l-2 border-sand-100 pl-6 py-2">
                    {product.description || "Material de alta resistencia industrial seleccionado para proyectos de construcción y carpintería profesional. Garantizamos calidad estructural y durabilidad."}
                 </p>
              </div>
            </div>
          </div>

          {/* Botón "Añadir al carrito" Sticky: Máximo protagonismo */}
          <div className="p-8 lg:p-12 bg-sand-50/50 border-t border-sand-100 shrink-0">
            <button 
              onClick={handleAddToCart}
              disabled={!product.stock}
              className={`
                w-full group relative overflow-hidden flex items-center justify-center gap-4 py-6 text-[11px] font-black uppercase tracking-[0.3em] transition-all duration-500
                ${product.stock 
                  ? 'bg-wood-950 text-white shadow-[0_15px_40px_rgba(0,0,0,0.15)] hover:shadow-wood-950/20 hover:scale-[1.02] active:scale-95' 
                  : 'bg-sand-200 text-sand-400 cursor-not-allowed'}
              `}
            >
              <div className="relative z-10 flex items-center gap-4">
                 <FiShoppingCart size={20} className="group-hover:translate-x-1 transition-transform duration-500" />
                 {product.stock ? 'Llevar Producto' : 'Agotado Temporalmente'}
              </div>
              {product.stock && (
                 <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700" />
              )}
            </button>
           
          </div>
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #e5e7eb;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #d1d5db;
        }
        @keyframes fade-in {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        @keyframes slide-up {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        .animate-fade-in { animation: fade-in 0.5s ease-out forwards; }
        .animate-slide-up { animation: slide-up 0.5s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
      `}</style>
    </div>
  )
}
