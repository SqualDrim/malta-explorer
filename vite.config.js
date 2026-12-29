import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createApi } from './server/api.js';

export default defineConfig(({ mode }) => {
  // Lu ici seulement : la clé reste côté serveur et n'est jamais envoyée au navigateur.
  const api = createApi(loadEnv(mode, process.cwd(), ''));
  const plugin = {
    name: 'api-hotels',
    configureServer: (server) => void server.middlewares.use('/api', api),
    configurePreviewServer: (server) => void server.middlewares.use('/api', api),
  };
  return {
    plugins: [react(), plugin],
    server: { host: 'localhost', port: 5173 },
    preview: { host: 'localhost', port: 5173 },
  };
});
