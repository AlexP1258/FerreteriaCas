import { createClient } from '@supabase/supabase-js'

// ─── Cliente de Supabase ─────────────────────────────────────────
// Usa únicamente la anon key pública. NUNCA incluir service_role aquí.
// Las credenciales se leen de variables de entorno (Vite: import.meta.env).

const supabaseUrl  = import.meta.env.VITE_SUPABASE_URL
const supabaseAnon = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!supabaseUrl || !supabaseAnon) {
  console.error(
    '[supabaseClient] Faltan variables de entorno. ' +
    'Crea un archivo .env.local basándote en .env.example'
  )
}

export const supabase = createClient(supabaseUrl, supabaseAnon)
