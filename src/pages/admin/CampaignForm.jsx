import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { formatToLocalDatetime, getCurrentLocalDatetime } from '../../utils/dates'
import { 
  FiX, FiCalendar, FiType, FiInfo, FiActivity, FiClock, FiPackage, FiAlertCircle
} from 'react-icons/fi'

const EMPTY_CAMPAIGN = {
  title: '',
  description: '',
  start_date: getCurrentLocalDatetime(),
  is_active: false
}

export default function CampaignForm({ campaign, onSave, onCancel }) {
  const isEdit = !!campaign
  const [form, setForm] = useState(campaign ? {
    ...campaign,
    start_date: formatToLocalDatetime(campaign.start_date) || getCurrentLocalDatetime()
  } : EMPTY_CAMPAIGN)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [campaignStats, setCampaignStats] = useState({ productCount: 0, maxEndDate: null })

  const set = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }))
  }

  // Cargar estadísticas automáticas de la campaña (productos vinculados y fechas)
  useEffect(() => {
    if (!isEdit) return
    
    async function fetchStats() {
      const { data, error } = await supabase
        .from('products')
        .select('offer_end_date, is_offer')
        .eq('campaign_id', campaign.id)
      
      if (!error && data) {
        const activeDiscounts = data.filter(p => p.is_offer)
        const endDates = activeDiscounts
          .map(p => p.offer_end_date ? new Date(p.offer_end_date).getTime() : 0)
          .filter(d => d > 0)
        
        const maxTs = endDates.length > 0 ? Math.max(...endDates) : null
        
        setCampaignStats({
          productCount: activeDiscounts.length,
          maxEndDate: maxTs ? new Date(maxTs) : null
        })
      }
    }
    fetchStats()
  }, [isEdit, campaign?.id])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) return
    
    // VALIDACIÓN: Solo bloqueamos si se intenta guardar la campaña como ACTIVA y no tiene productos.
    // Esto permite crear campañas inactivas ("borradores") para luego vincular productos.
    if (form.is_active && campaignStats.productCount === 0) {
      setError("No puedes activar esta campaña todavía. Primero debes vincular productos con descuentos desde el Catálogo.");
      setSaving(false);
      return
    }

    setSaving(true)
    setError(null)

    const payload = {
      title: form.title.trim(),
      description: form.description?.trim() || null,
      start_date: form.start_date ? new Date(form.start_date).toISOString() : null,
      // end_date se sincronizará automáticamente mediante los productos, 
      // pero guardamos el maxEndDate calculado para consistencia en la tabla campaigns si se desea
      end_date: campaignStats.maxEndDate ? campaignStats.maxEndDate.toISOString() : null,
      is_active: form.is_active
    }

    try {
        if (isEdit) {
            const { error: err } = await supabase.from('campaigns').update(payload).eq('id', campaign.id)
            if (err) throw err
        } else {
            const { error: err } = await supabase.from('campaigns').insert([payload])
            if (err) throw err
        }
        onSave()
    } catch (err) {
        setError(err.message)
    } finally {
        setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-white w-full max-w-lg shadow-2xl flex flex-col rounded-xl overflow-hidden animate-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="bg-wood-950 px-6 py-4 flex items-center justify-between border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <FiActivity className="text-orange-500" />
            <h2 className="text-white font-display font-medium text-lg tracking-tight">
              {isEdit ? 'Gestionar Campaña' : 'Nueva Campaña Automática'}
            </h2>
          </div>
          <button onClick={onCancel} className="p-2 text-white/40 hover:text-white transition-all"><FiX size={24} /></button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto bg-white p-6 md:p-8">
          <form id="campaign-form" onSubmit={handleSubmit} className="space-y-8">
            
            {error && (
              <div className="bg-red-50 border border-red-100 p-4 text-red-700 text-[10px] font-bold uppercase tracking-widest flex items-center gap-3 animate-in fade-in slide-in-from-top-1">
                <FiAlertCircle size={16} /> {error}
              </div>
            )}

            <div className="space-y-6">
              <div>
                <label className="field-label">Título de la Campaña *</label>
                <input type="text" required value={form.title} onChange={(e) => set('title', e.target.value)} className="field-input text-lg font-display" placeholder="Ej: Ofertas de Primavera" />
              </div>
              <div>
                <label className="field-label">Descripción Global</label>
                <textarea value={form.description} onChange={(e) => set('description', e.target.value)} className="field-input h-24" placeholder="Esta descripción aparecerá en el banner principal..." />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="field-label">Fecha de Inicio</label>
                  <input type="datetime-local" value={form.start_date} onChange={(e) => set('start_date', e.target.value)} className="field-input text-xs" />
                </div>
                <div>
                  <label className="field-label text-sand-400">Expiración Automática</label>
                  <div className="field-input bg-sand-50 text-xs text-wood-400 flex items-center gap-2 border-dashed">
                    <FiClock />
                    {campaignStats.maxEndDate ? campaignStats.maxEndDate.toLocaleString() : 'Pendiente de productos'}
                  </div>
                </div>
              </div>

              {/* Stats Card */}
              <div className="bg-wood-50/50 border border-wood-100 p-4 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <div className="w-10 h-10 bg-wood-100 rounded-full flex items-center justify-center text-wood-800">
                     <FiPackage />
                   </div>
                   <div>
                      <p className="text-[10px] font-black uppercase text-wood-500">Productos Vinculados</p>
                      <p className="font-bold text-wood-950">{campaignStats.productCount} activos</p>
                   </div>
                </div>
                <label className={`flex items-center gap-3 px-4 py-2 rounded-lg cursor-pointer transition-all ${form.is_active ? 'bg-green-600 text-white shadow-lg' : 'bg-sand-100 text-sand-400'}`}>
                  <span className="text-[9px] font-black uppercase">{form.is_active ? 'CAMPAÑA ACTIVA' : 'GUARDAR COMO BORRADOR'}</span>
                  <input type="checkbox" checked={form.is_active} onChange={(e) => set('is_active', e.target.checked)} className="w-4 h-4 accent-white" />
                </label>
              </div>

              <div className="p-4 bg-orange-50 border border-orange-100 rounded-lg">
                <p className="text-[9px] text-orange-800 leading-relaxed">
                  <FiInfo className="inline mr-1" /> <strong>Nota:</strong> Los productos se vinculan a esta campaña desde su propio panel de edición (Tab Descuentos). La campaña se cerrará automáticamente cuando expire el último descuento vinculado.
                </p>
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div className="bg-sand-50 px-6 py-6 border-t border-sand-200 flex items-center justify-between shrink-0">
          <button onClick={onCancel} className="text-[10px] font-black uppercase text-sand-400 hover:text-red-500 transition-colors">Cancelar</button>
          <button form="campaign-form" type="submit" disabled={saving || !form.title?.trim()} className="bg-wood-950 text-white px-10 py-4 text-[11px] font-black uppercase tracking-widest rounded-lg disabled:opacity-50 hover:bg-wood-800 shadow-xl">
            {saving ? 'Guardando...' : 'Guardar Cambios'}
          </button>
        </div>
      </div>

      <style>{`
        .field-label { display: block; font-size: 9px; font-weight: 900; text-transform: uppercase; letter-spacing: 0.15em; color: #8c7a66; margin-bottom: 10px; }
        .field-input { width: 100%; border: 1px solid #e8dece; background: #fafafa; padding: 10px 14px; border-radius: 6px; font-size: 13px; outline: none; transition: all 0.2s; }
        .field-input:focus { border-color: #54381d; background: #fff; }
      `}</style>
    </div>
  )
}
