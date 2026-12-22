// @ts-check
import { defineConfig } from 'astro/config';

import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  // Al desplegar, define aquí el origen público para canonical y Open Graph:
  // site: 'https://tu-dominio.example',
  integrations: [react(), mdx()],
});