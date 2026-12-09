import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
export default defineConfig({ plugins: [react(), tailwindcss(), VitePWA({ registerType: 'autoUpdate', includeAssets: [], manifest: { name: 'RK Consulting Portal', short_name: 'RK Portal', description: 'Enterprise portal application', theme_color: '#0f172a', background_color: '#f8fafc', display: 'standalone', start_url: '/', icons: [{ src: '/pwa-192.png', sizes: '192x192', type: 'image/png' }, { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' }] } }) ] })
