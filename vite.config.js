import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'bg/auth-bg.webp'],
      manifest: {
        name: 'Archive',
        short_name: 'Archive',
        description: 'A personal digital study library.',
        theme_color: '#101010',
        background_color: '#101010',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        // Only the app shell and static assets are precached. Supabase requests
        // (database, signed URLs, private files) are never cached by the service worker.
        globPatterns: ['**/*.{js,css,html,svg,woff2,webp,png,mjs}'],
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: []
      }
    })
  ],
  build: { chunkSizeWarningLimit: 900 }
});
