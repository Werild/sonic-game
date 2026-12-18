import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { defineConfig } from 'vite';

const rootDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig(({ command }) => {
  return {
    base: command === 'build' ? './' : '/',
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      {
        name: 'strip-local-crossorigin',
        apply: 'build',
        transformIndexHtml(html: string): string {
          return html
            .replace(/<script([^>]*)\scrossorigin(?=\s|>)([^>]*src="\.\/assets\/)/g, '<script$1$2')
            .replace(/<link([^>]*)\scrossorigin(?=\s|>)([^>]*href="\.\/assets\/)/g, '<link$1$2');
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, '.'),
      },
    },
    server: {
      // HMR and Vite WS are disabled in AI Studio to prevent port 24678 collisions and reload loops in the preview iframe.
      hmr: false,
      ws: false,
      watch: null,
      allowedHosts: true as const,
      cors: true,
    },
  };
});
