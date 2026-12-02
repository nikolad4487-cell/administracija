import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
export default defineConfig({base:'/formapoint-ui/',plugins:[react(),tailwindcss()],build:{target:'es2022',outDir:'../../public/formapoint-ui',emptyOutDir:true,chunkSizeWarningLimit:1500}});
