import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxyTarget = process.env.VITE_DEV_PROXY_TARGET || env.VITE_DEV_PROXY_TARGET || 'http://127.0.0.1:8000';

  return {
    plugins: [react()],
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router') ||
              id.includes('node_modules\\react\\') ||
              id.includes('node_modules\\react-dom\\') ||
              id.includes('node_modules\\react-router')
            ) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/axios') || id.includes('node_modules\\axios')) {
              return 'vendor-http';
            }
            if (id.includes('src/data/programs') || id.includes('src\\data\\programs')) {
              return 'catalogue-data';
            }
            return undefined;
          },
        },
      },
    },
    server: {
      proxy: {
        '/api': {
          target: proxyTarget,
          changeOrigin: true,
          rewrite: (path) => path.replace(/^\/api/, ''),
        },
      },
    },
  };
});
