import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const target = env.VITE_BACKEND_TARGET || 'https://localhost:7084';
  // The ASP.NET dev certificate is self-signed, so local HTTPS targets skip verification.
  const isLocalHttps = /^https:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(target);
  const proxy = { target, changeOrigin: true, secure: !isLocalHttps };
  // Extra host names the dev server answers to, e.g. an ngrok tunnel used in email links.
  const allowedHosts = (env.VITE_ALLOWED_HOSTS || '').split(',').map((h) => h.trim()).filter(Boolean);

  return {
    plugins: [react()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
    },
    server: {
      port: 5173,
      strictPort: true,
      allowedHosts,
      proxy: {
        '/api': proxy,
        '/uploads': proxy,
        '/hubs': { ...proxy, ws: true },
      },
    },
  };
});
