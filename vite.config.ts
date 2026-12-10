import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The preview hostname is supplied by the environment, so no hostname is committed.
const allowedHosts = (process.env.PREVIEW_HOST ?? '').split(',').map((h) => h.trim()).filter(Boolean);

export default defineConfig({
  plugins: [react()],
  appType: 'custom',
  server: allowedHosts.length ? { allowedHosts } : undefined,
  build: { outDir: 'dist', sourcemap: false },
});
