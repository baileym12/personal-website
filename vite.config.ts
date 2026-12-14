import { defineConfig, type Plugin } from 'vite';
import { renderJsonLd, renderMain } from './src/build/render';

// Renders the page content from src/data/site.ts into index.html at build
// (and dev) time, so the site is complete static HTML before any JS runs.
function content(): Plugin {
  return {
    name: 'btm12-content',
    transformIndexHtml: {
      order: 'pre',
      handler(html, ctx) {
        if (!ctx.filename.endsWith('index.html')) return html;
        return html.replace('<!--CONTENT-->', renderMain()).replace('<!--JSONLD-->', renderJsonLd());
      },
    },
  };
}

export default defineConfig({
  plugins: [content()],
  build: {
    target: 'es2022',
    // three.js is the bulk of the lazy-loaded 3D chunk (~145 KB gzipped).
    chunkSizeWarningLimit: 650,
    rollupOptions: { input: 'index.html' },
  },
});
