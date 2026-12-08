// @ts-check
import cloudflare from '@astrojs/cloudflare';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';
import { config } from './src/config';

export default defineConfig({
  site: config.url,
  output: 'server',
  adapter: cloudflare({ imageService: 'passthrough' }),
  trailingSlash: 'never',
  // No sessions used; skips the SESSION KV binding the adapter would otherwise provision.
  session: false,
  // shadcn/ui components are React; pages stay server-rendered and only interactive ones hydrate.
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
    // Pre-bundle the React client entry in dev: after a cache reset Vite can otherwise serve
    // react-dom/client as raw CommonJS and every island fails to hydrate.
    optimizeDeps: { include: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'recharts'] },
  },
});
