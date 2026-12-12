import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'node:url';
import { publication } from './scripts/publication.mjs';

const { listed } = publication();

export default defineConfig({
  site: 'https://Aster-Letter.github.io',
  output: 'static',
  compressHTML: true,
  integrations: [mdx(), sitemap({ filter: url => listed.has(new URL(url).pathname) })],
  vite: {
    resolve: {
      alias: {
        picomatch: fileURLToPath(new URL('./scripts/picomatch-interop.mjs', import.meta.url)),
      },
    },
  },
});
