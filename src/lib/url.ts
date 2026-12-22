/**
 * Prefijo público del sitio (Astro `base`). En GitHub Pages el proyecto vive en
 * `/sabores-de-casa/`; en local sin `base` sería `''`.
 */
const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Antepone el `base` configurado a una ruta absoluta del sitio ("/recetas/x"). */
export function withBase(path: string): string {
  if (!path.startsWith('/')) return path;
  return `${BASE_PATH}${path}`;
}
