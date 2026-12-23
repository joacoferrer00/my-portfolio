import { defineConfig } from 'astro/config'

export default defineConfig({
  output: 'static',
  site: 'https://joaquin-ferrer-portfolio.vercel.app',
  server: { port: 4321, host: '127.0.0.1' },
  devToolbar: { enabled: false },
  // one request less before first paint: the stylesheet is 12 kB
  build: { inlineStylesheets: 'always' },
  vite: { build: { cssTarget: 'chrome120', assetsInlineLimit: 0 } },
})
