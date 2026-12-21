import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

/** Fetch the two typefaces of the first screen together with the page, not after the styles. */
const preloadFonts = {
  name: 'preload-fonts',
  transformIndexHtml: {
    order: 'post',
    handler: (_, { bundle }) =>
      Object.keys(bundle ?? {})
        .filter((file) => /sofia-sans(-extra-condensed)?-latin-wght-normal.*\.woff2$/.test(file))
        .map((file) => ({ tag: 'link', attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `/${file}`, crossorigin: true }, injectTo: 'head' })),
  },
}

export default defineConfig({
  plugins: [react(), preloadFonts],
})
