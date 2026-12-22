# Sabores de casa

Recetario personal venezolano convertido en diario y menú 3D: **cinco bebidas y cinco platos de
casa**, cada uno con su nota personal, una guía para conseguir los ingredientes en México y un
escenario tridimensional con la bandera de Venezuela como objeto real.

Hecho con **Astro 7** (HTML estático), dos islas de React (**intro** y **escena R3F**) y
Content Collections validadas con Zod.

## Arranque rápido

```bash
npm install
npm run dev       # http://localhost:4321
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
| [React Three Fiber](https://r3f.docs.pmnd.rs/) + [drei](https://drei.docs.pmnd.rs/) + three | Escena 3D, bandera ondeando, tarjetas polaroid |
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
│   └── three/                 # Flag3D, PolaroidCard, mesa, layout y estilos de la escena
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
└── images/recetas/*.webp      # 10 fotos 900×1125 (4:5)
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

### 2. Escenario 3D (ruta híbrida)

- **Desktop** (aspecto del canvas `>= 1.4`): `<Canvas>` R3F con fondo noche cálida, halo cálido
  procedural, mesa redonda de madera y las 10 tarjetas polaroid en dos filas de 5 (bebidas arriba,
  platos abajo) más la bandera sobre la mesa a la derecha. Cada tarjeta toma su posición de
  `position` en el frontmatter, tiene una `CanvasTexture` dibujada en runtime (marco crema, foto
  4:5, número, tipo y título) y reacciona al hover con elevación, cursor pointer y un overlay DOM
  inferior con título, tagline y «Leer la receta →». Al hacer clic navega con
  `navigate('/recetas/[slug]')` de `astro:transitions/client`, así que la transición la gestiona
  `<ClientRouter />`. La escena se escala según el aspecto para que todo quepa sin recortes.
- **Móvil / tablet / retrato** (aspecto `< 1.4`): carrusel en anillo con arrastre horizontal y
  snap; la tarjeta del frente se agranda y las laterales giran. Overlay DOM con título, tagline,
  flechas anterior/siguiente, teclado ←/→ y «Leer la receta». Tocar una tarjeta lateral la gira al
  frente; tocar la del frente navega a la receta.
- **Bandera de Venezuela (`src/components/three/Flag3D.tsx`)**: objeto real en la escena — asta y
  base de latón, tela subdividida con textura procedural (franjas y 8 estrellas) que ondea
  desplazando vértices y recalculando normales en `useFrame`. Respeta `prefers-reduced-motion`.
- **Ruta híbrida**: las tarjetas usan fotos reales; el campo `model3d` ya existe (opcional) en el
  schema y en el contenido por si más adelante se generan `.glb` de los platos (Tripo3D/Meshy +
  `gltf-transform` con Draco + WebP) y se quieren intercambiar las polaroids por modelos.
- **Accesibilidad y SEO**: la escena es `client:only="react"`, por eso debajo hay un índice HTML
  completo con las 10 recetas enlazadas (también útil en móvil y sin WebGL). El hover de la
  tarjeta se refleja en un overlay DOM legible.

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
model3d: "/models/ponche-crema.glb"          # opcional, reservado para modelos .glb
position: [-4.11, 4.2, -0.3]                 # [x, y, z] en la escena desktop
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

El schema está en `src/content.config.ts`. Las posiciones actuales colocan las 10 tarjetas en dos
filas de 5 sobre la mesa: bebidas arriba (`y` ≈ 4.2, `z` ≈ −0.3 a −0.6) y platos abajo (`y` ≈ 2.0,
`z` ≈ 0.3 a 0.6), con `x` de −4.11 a 2.61; la bandera ocupa el lado derecho de la mesa. La vista
móvil ignora `position` y usa el carrusel en anillo.

### Fotos

- Sustituye los archivos de `public/images/recetas/` manteniendo el nombre del slug (o actualiza
  `image`). Formato recomendado: WebP o JPG 900×1125 (4:5).
- Al cambiar una foto, actualiza su crédito en `src/data/credits.ts` y `CREDITS.md` (o borra la
  entrada si la foto pasa a ser propia).
- Origen de las fotos actuales: imágenes de referencia aportadas para el recetario (vitamina de
  mercado, merengada de lechosa, bollos con leche y queso y arepitas dulces con anís), una foto
  atribuida a [Bizcochos y Sancochos](https://www.bizcochosysancochos.com/2025/10/torta-auyama-venezolana.html)
  para la torta de auyama, y fotos de Wikimedia Commons para el resto. Ver [CREDITS.md](./CREDITS.md).

## Decisiones tomadas del brief

- **Página dedicada vs modal**: se implementó la página dedicada `/recetas/[slug]` con Astro View
  Transitions (lo que ya planteaba la arquitectura y el árbol de archivos). La escena se remonta al
  volver a la mesa y la intro no reaparece.
- **Modelos `.glb` vs tarjetas 3D**: se arrancó por la ruta híbrida (escenario 3D real + tarjetas
  polaroid con fotos) y se dejó `model3d` opcional en el schema para migrar después.
- **Sin paleta bandera en la UI** y **sin modo cocina con checklists**.

## Créditos

- Recetas y textos: compartidos para este recetario personal.
- Fotos: imágenes aportadas como referencia, una foto de Bizcochos y Sancochos y fotos de Wikimedia
  Commons, con autoría y licencia en [CREDITS.md](./CREDITS.md) y en `/creditos`.
- Fuentes: Fraunces e Inter vía Fontsource (SIL Open Font License).

## Despliegue

El proyecto es 100 % estático (`npm run build` → `dist/`). Sirve tal cual en Cloudflare Pages,
Netlify, Vercel o cualquier hosting estático. Al desplegar, define `site` en `astro.config.mjs` con
el origen público para activar `canonical` y Open Graph (si se publica en un subdirectorio, ajusta
también `base`). Sin `site`, esas etiquetas se omiten para no filtrar un origen local de build.
