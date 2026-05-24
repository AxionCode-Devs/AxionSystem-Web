import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // ✅ VITAL: Define la ruta base. '/' significa que la app corre en la raíz del dominio/IP.
  base: '/',
  build: {
    // Aseguramos que la carpeta de salida se llame 'dist'
    outDir: 'dist',
    // Limpia la carpeta dist antes de cada compilación para no dejar basura vieja
    emptyOutDir: true,
  },
  server: {
    host: true,         // Escuchar en todas las interfaces de red
    allowedHosts: true, // Permitir cualquier host externo (ngrok, localtunnel, etc.)
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
});