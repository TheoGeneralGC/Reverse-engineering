import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
// @ts-ignore Server code is deliberately executable without a build step.
import { createApi } from './server/api.mjs';

export default defineConfig({
  plugins: [tailwindcss(), { name: 'workspace-records', configureServer(server) { server.middlewares.use(createApi()); }, configurePreviewServer(server) { server.middlewares.use(createApi()); } }],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  server: { host: '127.0.0.1', port: 4310, strictPort: true, fs: { strict: true, allow: [fileURLToPath(new URL('./', import.meta.url))] } },
  build: { target: 'es2022' },
});
