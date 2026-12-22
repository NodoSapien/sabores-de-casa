// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  // GitHub Pages (sitio de proyecto): https://nodosapien.github.io/sabores-de-casa/
  site: 'https://nodosapien.github.io',
  base: '/sabores-de-casa',
  integrations: [react(), mdx()],
});