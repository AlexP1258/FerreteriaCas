import { FiPlus, FiArrowRight } from 'react-icons/fi'
import { useCartContext } from '../../context/CartContext'
import toast from 'react-hot-toast'
import { getCloudinaryImageUrl } from '../../utils/cloudinary'
import { DISCOUNT_TYPES, getDiscountBadge, getBadgeColor } from '../../utils/discounts'

const FALLBACK_IMG = 'https://images.unsplash.com/photo-1589939705384-5185138a04b9?q=80&w=300&h=300&fit=crop'

export default function BannerProductCard({ product }) {
  const { addItem } = useCartContext()
  
  const handleAddToCart = (e) => {
    e.stopPropagation()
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
      }
    })
  }

  const imageUrl = getCloudinaryImageUrl(product.cloudinary_id) || FALLBACK_IMG

  return (
    <div className="flex-shrink-0 w-full bg-wood-950/40 border border-white/5 group hover:border-orange-500/30 transition-all duration-500 flex flex-col h-full shadow-2xl">
      <div className="relative aspect-[16/10] sm:aspect-video overflow-hidden">
        <img 
          src={imageUrl} 
          alt={product.name}
          className="w-full h-full object-cover grayscale group-hover:grayscale-0 group-hover:scale-105 transition-all duration-700"
        />
        <div className={`absolute top-0 left-0 ${getBadgeColor(product.discount_type)} text-white text-[10px] font-black px-3 py-1.5 uppercase tracking-widest`}>
          {getDiscountBadge(product)}
        </div>
      </div>
      
      <div className="p-5 flex flex-col flex-grow">
        <h4 className="text-white font-display text-lg mb-1 line-clamp-1">{product.name}</h4>
        <div className="flex items-center gap-3 mb-4">
            <span className="text-white text-xl font-bold font-display">${Number(product.price).toFixed(2)}</span>
            {product.original_price && (
                <span className="text-white/30 text-xs line-through">${Number(product.original_price).toFixed(2)}</span>
            )}
        </div>
        
        <button 
          onClick={handleAddToCart}
          className="mt-auto flex items-center justify-between w-full bg-white text-wood-950 px-4 py-3 text-[10px] font-black uppercase tracking-widest hover:bg-orange-600 hover:text-white transition-colors"
        >
          <span>Añadir al pedido</span>
          <FiPlus size={16} />
        </button>
      </div>
    </div>
  )
}
