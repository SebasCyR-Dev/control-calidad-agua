import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// En desarrollo, la API, la galería y las evidencias se piden al sistema real que corre en Docker
// (Caddy en https://localhost). Cambia DEV_API si usas otro puerto/dominio.
const API = process.env.DEV_API ?? 'https://localhost';
const proxy = { target: API, changeOrigin: true, secure: false };

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': proxy, '/media': proxy, '/evidencias': proxy },
  },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        // Las librerías pesadas (mapas y gráficos) van en trozos aparte: la portada carga más rápido.
        manualChunks(id: string) {
          if (!id.includes('node_modules')) return undefined;
          if (/[\\/](leaflet|react-leaflet|@react-leaflet)[\\/]/.test(id)) return 'mapas';
          if (/[\\/](recharts|d3-[^\\/]+|victory-vendor|internmap)[\\/]/.test(id)) return 'graficos';
          return undefined;
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
