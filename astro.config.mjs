// @ts-check
import { defineConfig } from 'astro/config';

// Static site. Spanish lives at "/", English at "/en/".
export default defineConfig({
  site: 'https://dulce-cacao-demo.example',
  i18n: {
    defaultLocale: 'es',
    locales: ['es', 'en'],
    routing: { prefixDefaultLocale: false },
  },
});
