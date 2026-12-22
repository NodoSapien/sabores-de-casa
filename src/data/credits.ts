export interface PhotoCredit {
  slug: string;
  recipeTitle: string;
  file: string;
  author: string;
  license: string;
  licenseUrl: string;
  source: string;
  note: string;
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
    file: 'Pumpkin Milkshake 1.jpg',
    author: '@joefoodie',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Pumpkin_Milkshake_1.jpg',
    note: 'Foto ilustrativa de un batido de calabaza.',
  },
  {
    slug: 'merengada-de-lechosa',
    recipeTitle: 'Merengada de lechosa',
    file: 'Batido de papaya.jpg',
    author: 'El Mono Español',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Batido_de_papaya.jpg',
    note: 'Foto ilustrativa de un batido de papaya.',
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
    file: 'Bollo de yuca.jpg',
    author: 'Jdvillalobos',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Bollo_de_yuca.jpg',
    note: 'Foto ilustrativa de bollos de yuca; la receta es de bollos de maíz con Harina P.A.N.',
  },
  {
    slug: 'torta-de-auyama',
    recipeTitle: 'Torta de auyama',
    file: 'Pumpkin Crumb Cake.jpg',
    author: 'slgckgc',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Pumpkin_Crumb_Cake.jpg',
    note: 'Foto ilustrativa de un pastel de calabaza; la torta de auyama no lleva base ni crumble.',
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
    file: 'Arepitas Food Macro.jpg',
    author: 'Steven Depolo',
    license: 'CC BY 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/2.0/',
    source: 'https://commons.wikimedia.org/wiki/File:Arepitas_Food_Macro.jpg',
    note: 'Foto ilustrativa de arepitas de maíz; la receta es dulce y con anís.',
  },
];

export const photoCreditsBySlug = Object.fromEntries(
  photoCredits.map((credit) => [credit.slug, credit]),
) as Record<string, PhotoCredit>;
