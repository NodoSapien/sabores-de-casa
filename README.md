# Sabores de casa

Recetario personal venezolano convertido en diario y menú 3D: **cinco bebidas y cinco platos de
casa**, cada uno con su nota personal, una guía para conseguir los ingredientes en México y un
escenario tridimensional con la bandera de Venezuela como objeto real.

Hecho con **Astro 7** (HTML estático), dos islas de React (**intro** y **escena R3F**) y
Content Collections validadas con Zod.

## Arranque rápido

```bash
npm install
npm run dev       # http://localhost:4321/sabores-de-casa/
npm run build     # genera dist/ estático
npm run preview   # sirve dist/
npm run check     # astro check (tipos y contenido)
```

Requiere Node `>= 22.23.4` (ver `package.json`).

## Stack

| Pieza | Uso |
|-------|-----|
| [Astro 7](https://astro.build/) | Sitio estático, Content Collections, View Transitions (`<ClientRouter />`) |
| [@astrojs/react](https://docs.astro.build/en/guides/integrations-guide/react/) | Islas de React para la intro y la escena |
| [@astrojs/mdx](https://docs.astro.build/en/guides/integrations-guide/mdx/) | Soporte por si se quiere pasar alguna receta a `.mdx` |
| [React Three Fiber](https://r3f.docs.pmnd.rs/) + [drei](https://drei.docs.pmnd.rs/) + three | Escena 3D, modelos de los platos, mesa giratoria y bandera ondeando |
| [Fontsource](https://fontsource.org/) | Fuentes autoalojadas: Fraunces y Inter (sin CDN en runtime) |
| Zod (`astro/zod`) | Validación del frontmatter de las 10 recetas |

## Estructura

```text
src/
├── content/
│   └── recetas/
│       ├── ponche-crema.md
│       ├── vitamina-de-mercado.md
│       ├── merengada-de-lechosa.md
│       ├── papelon-con-limon.md
│       ├── chicha-criolla.md
│       ├── bollos-con-leche-y-queso.md
│       ├── torta-de-auyama.md
│       ├── tajadas-con-queso-blanco.md
│       ├── cachapa-casera.md
│       └── arepitas-dulces-con-anis.md
├── content.config.ts          # Schema Zod de la colección `recetas`
├── components/
│   ├── IntroGate.tsx          # Isla React: bienvenida única con localStorage
│   ├── IntroGate.module.css
│   ├── RecetaCard.astro       # Tarjeta del índice editorial (home)
│   ├── Scene3D.tsx            # Isla R3F: canvas, layout desktop/móvil, overlay
│   ├── SiteHeader.astro
│   ├── SiteFooter.astro
│   └── three/                 # Flag3D, dishes/DishModel, mesa, layout y estilos de la escena
├── data/
│   └── credits.ts             # Créditos de fotos (usado por /creditos y la receta)
├── layouts/
│   └── BaseLayout.astro       # Meta, fonts, <ClientRouter />, anti-flash e IntroGate
├── lib/
│   └── inline.ts              # Énfasis Markdown seguro para `clave` y `note`
├── pages/
│   ├── index.astro            # Escena 3D + índice editorial "El recetario completo"
│   ├── recetas/[slug].astro   # Vista tipo blog/diario de cada receta
│   ├── creditos.astro         # Atribuciones y licencias de las fotos
│   └── 404.astro
├── styles/
│   └── global.css             # Tokens de diseño, layout, receta, créditos, responsive
└── types/
    └── scene.ts               # Contrato SceneItem entre Astro y la isla 3D
public/
├── favicon.svg
├── favicon.ico
└── images/recetas/
    ├── *.webp                 # 10 fotos 900×1125 (4:5)
    └── tex/*.webp             # Texturas derivadas de las fotos (generadas)
scripts/
└── build-dish-textures.mjs    # Recorta texturas reales de las fotos para los modelos 3D
odd/ ...                       # no forma parte del repo; ver documentación de proceso
CREDITS.md                     # Atribución de fotos (espejo de src/data/credits.ts)
```

## Cómo funciona

### 1. Bienvenida de una sola vez

- El overlay es la isla `IntroGate` (`client:load`, `transition:persist` en el layout, así no
  reaparece al navegar con View Transitions).
- Un script inline en el `<head>` (`BaseLayout.astro`) lee `localStorage['sabores-intro-v1']` y
  añade la clase `intro-seen` al `<html>` antes del primer pintado; el CSS oculta `.intro-gate`.
  Sin parpadeo en visitas repetidas.
- Al pulsar **«Pasar a la mesa»** se guarda `seen` en `localStorage`, el overlay se desvanece y se
  libera el scroll. El botón **«Repetir bienvenida»** de la cabecera de la mesa emite el evento
  `sabores:open-intro` y la isla vuelve a abrirse.
- La bandera del sello es un SVG con las 8 estrellas en arco y un vaivén CSS sutil (se desactiva con
  `prefers-reduced-motion`). La paleta de la interfaz es papel/café/terracota: **la bandera nunca
  se usa como paleta de la UI**.

### 2. Escenario 3D (mesa giratoria con modelos)

- **Desktop** (aspecto del canvas `>= 1.4`): `<Canvas>` R3F con fondo noche cálida, halo cálido
  procedural y una mesa redonda de madera vista en ángulo 3/4. La mesa gira como plato giratorio
  (auto-rotación lenta y continua; se pausa al pasar el cursor sobre un plato o al arrastrar) y
  lleva encima los **10 modelos 3D de los platos** en anillo, más la **bandera de Venezuela en el
  centro** sobre el eje de giro. Arrastrar horizontalmente sobre el lienzo hace girar la mesa.
  Cada plato reacciona al hover con elevación y escala amortiguadas, cursor pointer y el overlay
  inferior con título, tagline y «Leer la receta →»; al hacer clic navega con
  `navigate('/recetas/[slug]')` de `astro:transitions/client` (View Transitions). Un arrastre no
  dispara la navegación.
- **Móvil / tablet / retrato** (aspecto `< 1.4`): cambia el layout a un carrusel en anillo con
  arrastre horizontal y snap; el plato del frente se agranda y los laterales giran. Overlay DOM
  con título, tagline, flechas anterior/siguiente, teclado ←/→ y «Leer la receta». Tocar un plato
  lateral lo gira al frente; tocar el del frente navega a la receta. La cámara móvil es propia y
  no usa el encuadre de escritorio.
- **Modelos de los platos (`src/components/three/dishes/DishModel.tsx`)**: 10 piezas procedurales
  (R3F/three) con la vajilla y el montaje de cada foto: botella de Ponche Crema con etiqueta,
  medallón y tapa reales; vasos plásticos de vitamina, papelón y chicha con pitillo, hielo, limón
  y canela; copa sin tallo de merengada con papaya en palillo azul; plato de bollos con mantequilla
  y manto de queso rallado; torta de auyama con superficie caramelizada brillante y miga; tajadas
  sobre plato de peltre y mantel tejido; cachapa en budare; y arepitas dulces abiertas con queso.
  Las **texturas** (etiqueta, medallón, tapa, superficies de torta, cachapa, arepa, queso, tejido,
  superficies de las bebidas) se extraen de las fotos reales con
  `node scripts/build-dish-textures.mjs` y se guardan en `public/images/recetas/tex/`. Los hilos
  de queso y las especias usan instancias (`InstancedMesh`).
- **Bandera de Venezuela (`src/components/three/Flag3D.tsx`)**: objeto real en el centro de la
  mesa — base y asta de latón, tela subdividida (88×58) con textura procedural de alta resolución
  (franjas, 8 estrellas en arco, trama y costuras) que ondea desplazando vértices y recalculando
  normales en `useFrame`, con colores vivos (`toneMapped: false`). Respeta
  `prefers-reduced-motion` (ondeo congelado, sin auto-rotación de la mesa; el arrastre manual
  sigue disponible).
- **Ruta híbrida y `model3d`**: la escena usa modelos procedurales con texturas derivadas de las
  fotos; el campo opcional `model3d` sigue en el schema por si se prefiere intercambiar algún
  plato por un `.glb`.
- **Accesibilidad y SEO**: la escena es `client:only="react"`, por eso debajo hay un índice HTML
  completo con las 10 recetas enlazadas (también útil en móvil y sin WebGL). El hover del plato
  se refleja en un overlay DOM legible.

### 3. Vista de receta (`/recetas/[slug]`)

Tres bloques, sin checklists ni «modo cocina»:

1. **Por qué está aquí** — la nota personal de cada receta (con énfasis Markdown seguro).
2. **Guía de ingredientes (cómo conseguirlo en México)** — filas «En Venezuela → En México» con el
   nombre local, el equivalente mexicano y dónde buscarlo (`sourcing`).
3. **La esencia** — la *Clave* como cita destacada y *Cómo se hace* en texto directo (cuerpo
   Markdown de cada archivo).

La foto va en un marco tipo polaroid con su crédito y nota de imagen ilustrativa, y hay navegación
anterior/siguiente entre las 10 recetas.

## Contenido: cómo editar o añadir una receta

Cada receta es un archivo `.md` en `src/content/recetas/`; el `id` (slug) sale del nombre del
archivo y la URL es `/recetas/<slug>`.

```yaml
---
title: "Ponche crema casero"                 # string
tagline: "El brindis de diciembre, servido bien frío." # frase corta para el hover y el encabezado
kind: "bebida"                               # "bebida" | "comida"
order: 1                                     # entero 1..10 (define orden y numeración)
image: "/images/recetas/ponche-crema.webp"   # ruta pública; ideal 900×1125 (4:5)
model3d: "/models/ponche-crema.glb"          # opcional, reservado (hoy los modelos son procedurales)
position: [-4.11, 4.2, -0.3]                 # [x, y, z] heredado de la cuadrícula anterior (la escena usa el anillo)
clave: "Ron añejo oscuro..."                 # la Clave de la receta
note: "Más espeso que el *rompope*..."       # Por qué está aquí (acepta **fuerte** y *cursiva*)
sourcing:
  - veName: "Ron añejo oscuro"
    mxEquivalent: "Ron añejo oscuro (no blanco)"
    whereToFind: "Licorerías o pasillo de destilados del súper."  # opcional
---

Aquí va el texto de **Cómo se hace** en Markdown.
```

La guía de ingredientes solo lista lo que cambia de nombre o necesita una pista útil (dónde se
vende el piloncillo en cono, que la Harina P.A.N. está en Walmart o Chedraui, que no sirve Maseca,
etc.); `whereToFind` es opcional y no se rellena con obviedades tipo «pasillo de lácteos».

El schema está en `src/content.config.ts`. En escritorio los 10 platos se reparten en un anillo
alrededor de la bandera (radio ≈ 2.6, ordenados por `order`) y la vista móvil usa su propio
carrusel en anillo; `position` se conserva en el frontmatter como dato heredado del layout
anterior en cuadrícula.

### Fotos

- Sustituye los archivos de `public/images/recetas/` manteniendo el nombre del slug (o actualiza
  `image`). Formato recomendado: WebP o JPG 900×1125 (4:5).
- Al cambiar una foto, actualiza su crédito en `src/data/credits.ts` y `CREDITS.md` (o borra la
  entrada si la foto pasa a ser propia).
- Origen de las fotos actuales: imágenes de referencia aportadas para el recetario (vitamina de
  mercado, merengada de lechosa, bollos con leche y queso y arepitas dulces con anís), una foto
  atribuida a [Bizcochos y Sancochos](https://www.bizcochosysancochos.com/2025/10/torta-auyama-venezolana.html)
  para la torta de auyama, y fotos de Wikimedia Commons para el resto. Ver [CREDITS.md](./CREDITS.md).
- Las texturas de los modelos 3D (`public/images/recetas/tex/`) son recortes de esas mismas fotos
  y se regeneran con `node scripts/build-dish-textures.mjs`; si cambias una foto, vuelve a ejecutar
  el script para actualizar sus texturas.

## Decisiones tomadas del brief

- **Página dedicada vs modal**: se implementó la página dedicada `/recetas/[slug]` con Astro View
  Transitions (lo que ya planteaba la arquitectura y el árbol de archivos). La escena se remonta al
  volver a la mesa y la intro no reaparece.
- **Modelos 3D vs tarjetas**: las tarjetas polaroid se sustituyeron por 10 modelos 3D procedurales
  de los platos, con texturas derivadas de las fotos reales, sobre una mesa giratoria con la
  bandera en el centro. `model3d` queda opcional en el schema por si se quiere intercambiar algún
  plato por un `.glb`.
- **Sin paleta bandera en la UI** y **sin modo cocina con checklists**.

## Créditos

- Recetas y textos: compartidos para este recetario personal.
- Fotos: imágenes aportadas como referencia, una foto de Bizcochos y Sancochos y fotos de Wikimedia
  Commons, con autoría y licencia en [CREDITS.md](./CREDITS.md) y en `/creditos`.
- Fuentes: Fraunces e Inter vía Fontsource (SIL Open Font License).

## Despliegue (GitHub Pages)

Sitio publicado: **https://nodosapien.github.io/sabores-de-casa/**

- `astro.config.mjs` define `site: 'https://nodosapien.github.io'` y `base: '/sabores-de-casa'`;
  `src/lib/url.ts` (`withBase`) antepone ese prefijo a los enlaces internos, imágenes, favicon y
  texturas de los modelos. Con eso funcionan `canonical`, Open Graph y las rutas bajo el
  subdirectorio del proyecto.
- `.github/workflows/deploy.yml` construye el sitio y lo publica en GitHub Pages en cada push a
  `main` (o manualmente con `workflow_dispatch`). Requiere que Pages use **GitHub Actions** como
  origen (Settings → Pages → Source: GitHub Actions; el repo ya está configurado así).
- `public/.nojekyll` evita que Pages procese los archivos con Jekyll.
- El proyecto es 100 % estático (`npm run build` → `dist/`), así que también se puede servir en
  cualquier otro hosting estático; si se publica en la raíz de un dominio, quita `base` (o ajústalo)
  en `astro.config.mjs` y actualiza `site`.
