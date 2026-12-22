import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const recetas = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/recetas' }),
  schema: z.object({
    title: z.string(),
    tagline: z.string(),
    kind: z.enum(['bebida', 'comida']),
    order: z.number().int().min(1),
    image: z.string(),
    model3d: z.string().optional(),
    position: z.tuple([z.number(), z.number(), z.number()]),
    clave: z.string(),
    note: z.string(),
    sourcing: z
      .array(
        z.object({
          veName: z.string(),
          mxEquivalent: z.string(),
          whereToFind: z.string().optional(),
        }),
      )
      .min(1),
  }),
});

export const collections = { recetas };
