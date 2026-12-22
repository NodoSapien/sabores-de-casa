export interface PhotoCredit {
  slug: string;
  recipeTitle: string;
  file: string;
  author: string;
  license: string;
  licenseUrl?: string;
  source?: string;
  note?: string;
}

export const photoCredits: PhotoCredit[] = [
  {
    slug: 'ponche-crema',
    recipeTitle: 'Ponche crema casero',
    file: 'Ponche crema.jpg',
    author: 'Stiven David Licon Contreras',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Ponche_crema.jpg',
    note: 'Foto ilustrativa de una botella comercial de ponche crema; la receta es casera.',
  },
  {
    slug: 'vitamina-de-mercado',
    recipeTitle: 'Vitamina de mercado',
    file: 'Captura aportada para el recetario',
    author: 'Autor del recetario',
    license: 'Imagen aportada',
    note: 'Recorte de una imagen de referencia aportada por el autor: vitamina de auyama cremosa en vaso plástico con pitillo.',
  },
  {
    slug: 'merengada-de-lechosa',
    recipeTitle: 'Merengada de lechosa',
    file: 'Imagen aportada para el recetario',
    author: 'Autor del recetario',
    license: 'Imagen aportada',
    note: 'Imagen de referencia aportada por el autor: merengada de papaya de color claro por la leche.',
  },
  {
    slug: 'papelon-con-limon',
    recipeTitle: 'Papelón con limón',
    file: 'Papelón con limón 2.jpg',
    author: 'Muago',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Papel%C3%B3n_con_lim%C3%B3n_2.jpg',
    note: 'Foto ilustrativa de papelón con limón servido en vaso.',
  },
  {
    slug: 'chicha-criolla',
    recipeTitle: 'Chicha criolla (de espaguetis)',
    file: 'Chicha venezolana.jpg',
    author: 'Muago',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Chicha_venezolana.jpg',
    note: 'Foto ilustrativa de chicha venezolana con canela; la receta usa espaguetis.',
  },
  {
    slug: 'bollos-con-leche-y-queso',
    recipeTitle: 'Bollos con leche y queso',
    file: 'Imagen aportada para el recetario',
    author: 'Autor del recetario',
    license: 'Imagen aportada',
    note: 'Imagen de referencia aportada por el autor: bollos de maíz blancos con queso blanco rallado y mantequilla.',
  },
  {
    slug: 'torta-de-auyama',
    recipeTitle: 'Torta de auyama',
    file: 'torta-auyama-venezolana.JPG',
    author: 'Bizcochos y Sancochos',
    license: '© Bizcochos y Sancochos',
    source: 'https://www.bizcochosysancochos.com/2025/10/torta-auyama-venezolana.html',
    note: 'Foto de la receta publicada en Bizcochos y Sancochos (enlace aportado por el autor del recetario).',
  },
  {
    slug: 'tajadas-con-queso-blanco',
    recipeTitle: 'Tajadas con queso blanco',
    file: 'Tajada de plátano horneado con queso llanero.jpg',
    author: 'Muago',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    source:
      'https://commons.wikimedia.org/wiki/File:Tajada_de_pl%C3%A1tano_horneado_con_queso_llanero.jpg',
    note: 'Foto ilustrativa de tajada de plátano horneado con queso llanero rallado.',
  },
  {
    slug: 'cachapa-casera',
    recipeTitle: 'Cachapa casera',
    file: "Cachapa con queso e'mano.jpg",
    author: 'Luis Miguel Badolato Otero',
    license: 'CC BY-SA 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
    source: "https://commons.wikimedia.org/wiki/File:Cachapa_con_queso_e%27mano.jpg",
    note: 'Cachapas con queso de mano.',
  },
  {
    slug: 'arepitas-dulces-con-anis',
    recipeTitle: 'Arepitas dulces con anís',
    file: 'Imagen aportada para el recetario',
    author: 'Autor del recetario',
    license: 'Imagen aportada',
    note: 'Imagen de referencia aportada por el autor: arepa frita dulce, abierta y rellena de queso blanco rallado.',
  },
];

export const photoCreditsBySlug = Object.fromEntries(
  photoCredits.map((credit) => [credit.slug, credit]),
) as Record<string, PhotoCredit>;
