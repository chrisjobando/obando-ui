import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  // The local preview imports the packaged shell and CSS. Keep dist/ watched
  // when svelte-package rebuilds them while the dev server is running.
  build: { emptyOutDir: false },
  plugins: [
    svelte(),
    {
      name: 'local-guide-preview',
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          if (request.url !== '/') return next();
          response.writeHead(302, { Location: '/reference/local-preview/' });
          response.end();
        });
      }
    }
  ]
});
