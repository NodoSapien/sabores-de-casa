export type ScenePosition = [number, number, number];

export type SceneItemKind = 'bebida' | 'comida';

/**
 * Datos mínimos que la escena 3D necesita de cada receta.
 * Se serializan desde Astro hacia la isla React `Scene3D`.
 */
export interface SceneItem {
  slug: string;
  title: string;
  tagline: string;
  kind: SceneItemKind;
  order: number;
  image: string;
  position: ScenePosition;
}
