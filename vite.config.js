import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// ─── Vite Config ──────────────────────────────────────────────────
// historyApiFallback permite que /admin sirva el mismo index.html
// para que React pueda detectar la ruta y renderizar el panel admin.

export default defineConfig({
  plugins: [react()],
  server: {
    historyApiFallback: true,
  },
})
