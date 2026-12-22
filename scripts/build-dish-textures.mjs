#!/usr/bin/env node
/**
 * Generates photo-derived textures for the procedural 3D dish models from the
 * reference photos in public/images/recetas/.
 *
 * Usage: node scripts/build-dish-textures.mjs
 * Output: public/images/recetas/tex/*.webp
 */
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = path.join(root, 'public/images/recetas');
const outDir = path.join(srcDir, 'tex');

/** crop boxes are [left, top, width, height, outW, outH, quality, saturation?] in the 900x1125 reference photos */
const CROPS = [
  // Ponche Crema — real label, shoulder medallion and cap sleeve
  ['ponche-crema', 'ponche-label', [329, 695, 240, 285], 512, 608, 92],
  ['ponche-crema', 'ponche-medallion', [416, 507, 82, 94], 256, 294, 92],
  ['ponche-crema', 'ponche-cap', [402, 236, 95, 122], 256, 328, 90],
  // Torta de auyama — glossy caramelized top and moist crumb
  ['torta-de-auyama', 'torta-caramel', [455, 588, 330, 112], 768, 360, 88],
  ['torta-de-auyama', 'torta-crumb', [498, 718, 204, 234], 512, 588, 90, 0.92],
  // Cachapa — mottled toasted surface
  ['cachapa-casera', 'cachapa-top', [450, 560, 430, 430], 768, 768, 88],
  // Arepitas — blistered crust, cheese filling, rustic board
  ['arepitas-dulces-con-anis', 'arepita-crust', [400, 300, 480, 146], 960, 292, 90],
  ['arepitas-dulces-con-anis', 'arepita-cheese', [340, 430, 500, 290], 768, 446, 90],
  ['arepitas-dulces-con-anis', 'arepita-wood', [330, 790, 570, 200], 768, 270, 86],
  // Bollos — cheese blanket and bollo skin with butter
  ['bollos-con-leche-y-queso', 'bollos-cheese', [150, 360, 590, 440], 768, 572, 90],
  // Tajadas — fried plantain, cheese and woven placemat
  ['tajadas-con-queso-blanco', 'tajadas-plantain', [350, 185, 150, 100], 640, 427, 90],
  ['tajadas-con-queso-blanco', 'tajadas-cheese', [262, 330, 300, 370], 512, 512, 90],
  ['tajadas-con-queso-blanco', 'tajadas-weave', [650, 4, 200, 96], 512, 246, 90],
  // Drinks — real top surfaces
  ['chicha-criolla', 'chicha-top', [230, 414, 315, 80], 512, 512, 88, 1.18],
  ['vitamina-de-mercado', 'vitamina-top', [310, 490, 330, 250], 512, 512, 88, 1.35],
  ['merengada-de-lechosa', 'merengada-top', [250, 420, 410, 220], 512, 512, 88, 1.3],
];

await mkdir(outDir, { recursive: true });

for (const [source, name, [left, top, width, height], outW, outH, quality, saturation] of CROPS) {
  const file = path.join(srcDir, `${source}.webp`);
  let pipeline = sharp(file)
    .extract({ left, top, width, height })
    .resize(outW, outH, { fit: 'fill', kernel: 'lanczos3' });
  if (saturation) pipeline = pipeline.modulate({ saturation });
  await pipeline.webp({ quality }).toFile(path.join(outDir, `${name}.webp`));
  console.log(`texture  ${name}.webp  (${width}x${height} -> ${outW}x${outH}) from ${source}`);
}

console.log(`\n${CROPS.length} textures written to public/images/recetas/tex/`);
