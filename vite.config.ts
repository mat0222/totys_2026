import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { resolve } from 'node:path'

// https://vite.dev/config/
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        premios: resolve(__dirname, 'premios.html'),
        toty: resolve(__dirname, 'toty.html'),
        balon: resolve(__dirname, 'balon-de-oro.html'),
        guante: resolve(__dirname, 'guante-de-oro.html'),
        aura: resolve(__dirname, 'premio-aura.html'),
        socrates: resolve(__dirname, 'premio-socrates.html'),
        resultados: resolve(__dirname, 'resultados.html'),
        resumen: resolve(__dirname, 'resumen.html'),
        credencial: resolve(__dirname, 'credencial.html'),
        mInicio: resolve(__dirname, 'm/index.html'),
        mToty: resolve(__dirname, 'm/toty.html'),
        mBalon: resolve(__dirname, 'm/balon-de-oro.html'),
        mGuante: resolve(__dirname, 'm/guante-de-oro.html'),
        mAura: resolve(__dirname, 'm/premio-aura.html'),
        mSocrates: resolve(__dirname, 'm/premio-socrates.html'),
        mResultados: resolve(__dirname, 'm/resultados.html'),
        mResumen: resolve(__dirname, 'm/resumen.html'),
        mCredencial: resolve(__dirname, 'm/credencial.html'),
      },
    },
  },
})
