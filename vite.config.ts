import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'paint-loader-first',
      apply: 'build',
      // Keep the first paint independent of the generated stylesheets. The
      // module still waits for them before measuring the studio viewport.
      transformIndexHtml(html) {
        const css = /<link rel="stylesheet"[^>]*>/g
        const links = html.match(css)
        if (!links) return html
        return html.replace(css, '').replace('</body>', () => links.join('\n') + '\n</body>')
      },
    },
  ],
  base: './',
  build: { assetsInlineLimit: 0 },
})
