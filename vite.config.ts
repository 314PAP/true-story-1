import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig } from 'vite';

const APP_VERSION = '1.0.0';
const BUILD_ID = `${APP_VERSION}-${Date.now().toString(36)}`;

export default defineConfig(() => {
  return {
    base: process.env.VITE_BASE_PATH || './',
    define: {
      __APP_VERSION__: JSON.stringify(APP_VERSION),
      __BUILD_ID__: JSON.stringify(BUILD_ID),
    },
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'stamp-service-worker-version',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const swSrc = path.resolve(import.meta.dirname, 'public/sw.js');
          const swDist = path.resolve(import.meta.dirname, 'dist/sw.js');
          if (fs.existsSync(swSrc)) {
            const content = fs
              .readFileSync(swSrc, 'utf-8')
              .replace(/__SW_BUILD_ID__/g, BUILD_ID);
            fs.writeFileSync(swDist, content, 'utf-8');
          }
        },
      },
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(import.meta.dirname, 'dist');
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react', 'three'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
      },
    },
    build: {
      chunkSizeWarningLimit: 750,
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              { name: 'three', test: /[\\/]node_modules[\\/]three[\\/]/ },
              { name: 'firebase', test: /[\\/]node_modules[\\/]@?firebase[\\/]/ },
              { name: 'vendor', test: /[\\/]node_modules[\\/]/ },
            ],
          },
        },
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
