import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

const packageJson = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
) as { version: string };

function gitValue(args: string, fallback: string): string {
  try {
    return execSync(`git ${args}`, { encoding: 'utf8' }).trim();
  } catch {
    return fallback;
  }
}

const buildCommit = process.env.NOTEOR_BUILD_COMMIT || gitValue('rev-parse --short HEAD', 'dev');
const releaseDate = process.env.NOTEOR_RELEASE_DATE || gitValue('log -1 --format=%cI', new Date().toISOString());
const buildDate = new Date().toISOString();

const buildInfoPlugin: Plugin = {
  name: 'noteor-build-info',
  generateBundle() {
    this.emitFile({
      type: 'asset',
      fileName: 'version.json',
      source: `${JSON.stringify({
        version: packageJson.version,
        commit: buildCommit,
        releaseDate,
        buildDate,
      }, null, 2)}\n`,
    });
  },
};

export default defineConfig({
  define: {
    __NOTEOR_APP_VERSION__: JSON.stringify(packageJson.version),
    __NOTEOR_BUILD_COMMIT__: JSON.stringify(buildCommit),
    __NOTEOR_RELEASE_DATE__: JSON.stringify(releaseDate),
    __NOTEOR_BUILD_DATE__: JSON.stringify(buildDate),
  },
  plugins: [
    react(),
    buildInfoPlugin,
    VitePWA({
      injectRegister: false,
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        id: '/',
        name: 'Noteor',
        short_name: 'Noteor',
        description: 'Application de notes avec support multimédia et synchronisation E2EE',
        theme_color: '#4F46E5',
        background_color: '#ffffff',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        skipWaiting: true,
        clientsClaim: true,
        importScripts: ['sw-sync.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: /\/api\/v1\/.*/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /\/version\.json$/i,
            handler: 'NetworkOnly',
          },
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts-cache' },
          },
        ],
      },
      devOptions: {
        enabled: true,
      },
    }),
  ],
  worker: {
    format: 'es',
  },
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 3000,
  },
});
