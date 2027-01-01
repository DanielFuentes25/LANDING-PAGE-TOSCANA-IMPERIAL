# Edificio Toscana Imperial

Página web de un edificio residencial del barrio La Toscana, en Sincelejo (Sucre, Colombia). Al bajar por la página, una
maqueta 3D del edificio se abre piso por piso y enciende las luces del apartamento que estás mirando.

![La maqueta se abre desde el lobby hasta la terraza a medida que se baja por la página](docs/recorrido.webp)

## Qué puedes hacer en la página

- **Recorrer el edificio.** Baja por la página o toca un piso en el panel del ascensor, del lobby a la terraza.
- **Explorar cada unidad.** Toca un apartamento en la maqueta para ver su área, su distribución y su plano. También
  puedes girar el edificio arrastrándolo.
- **Comparar los apartamentos y los apartaestudios** en sus propias páginas, con planos, pisos y preguntas frecuentes.
- **Conocer los interiores y las zonas comunes** con las imágenes del portafolio.
- **Ubicar el edificio** en Google Maps, trazar la ruta y ver qué queda cerca caminando.
- **Escribir por WhatsApp o llamar.** El mensaje de WhatsApp ya menciona la unidad que estás viendo y, para llamar,
  escoges entre los dos números.

|                                               Apartaestudios, pisos 6 y 7                                                |                                         Terraza, último nivel                                         |
| :----------------------------------------------------------------------------------------------------------------------: | :---------------------------------------------------------------------------------------------------: |
| <img src="docs/apartaestudios.jpg" width="400" alt="Piso 6 abierto, con el apartaestudio Tipo 1 iluminado y su ficha" /> | <img src="docs/terraza.jpg" width="400" alt="Último nivel, con la terraza y el jacuzzi iluminados" /> |

Los apartamentos, los apartaestudios y el barrio tienen su propia página:

![Portadas de las páginas Apartamentos, Apartaestudios y Barrio La Toscana](docs/paginas.jpg)

En el celular, la maqueta va arriba y la ficha de cada unidad, abajo:

![Cuatro pantallas de celular: portada, piso 6, terraza e interiores](docs/celular.jpg)

_Imágenes de referencia. La maqueta es una recreación ilustrativa hecha sobre los planos del proyecto._

## Cómo está hecha

| Parte                | Tecnología                                 |
| -------------------- | ------------------------------------------ |
| Página               | React 19 y TypeScript, con Vite            |
| Maqueta 3D           | Three.js con sombreadores propios en GLSL  |
| Estado del recorrido | Zustand                                    |
| Estilos              | CSS Modules                                |
| Pruebas y calidad    | Vitest, Testing Library, oxlint y Prettier |

- **El edificio se genera con código.** Los programas de `tools/building-model` levantan muros, muebles y texturas a
  partir de los planos, y calculan la luz con trazado de rayos. El navegador recibe la luz ya calculada, así la maqueta
  le exige menos al celular.
- **El contenido no espera al 3D.** La compilación escribe el texto de cada página en su propio HTML y la maqueta, que solo
  está en el inicio, se descarga después. En un celular simulado con 4G lenta, el texto aparece en 1 segundo y la maqueta
  en 8.
- **Siempre hay algo que ver.** Si el equipo no puede mostrar 3D o tiene activado el ahorro de datos, el recorrido sigue
  con imágenes fijas de cada piso.
- **Accesible.** Se puede usar con el teclado y respeta la opción “reducir movimiento” del sistema.

Las decisiones de diseño y los detalles de la maqueta están en [`DESIGN.md`](DESIGN.md).

## Ejecutarla en tu computador

Necesitas [Node.js](https://nodejs.org) 22.18 o más nuevo. Descarga este repositorio y ejecuta dentro de la carpeta:

```
npm install
npm run dev
```

Abre la dirección que aparece, normalmente http://localhost:5173. En Windows, si PowerShell no deja ejecutar scripts,
escribe `npm.cmd` en lugar de `npm`.

| Comando           | Para qué sirve                                          |
| ----------------- | ------------------------------------------------------- |
| `npm run dev`     | Trabajar en la página; los cambios se ven al guardar    |
| `npm run build`   | Preparar la versión para publicar, en `dist/`           |
| `npm run preview` | Abrir esa versión con las cabeceras de seguridad reales |
| `npm run deploy`  | Compilar la página y publicarla en su dominio           |
| `npm run check`   | Revisar el código, los tipos y las pruebas              |
| `npm run audit`   | Buscar vulnerabilidades conocidas en las librerías      |
| `npm run format`  | Dar formato al código                                   |

Para verla en un celular, conéctalo a la misma red del computador, ejecuta `npm run build` y luego
`npm run preview -- --host`, y abre en el celular la dirección que aparece junto a `Network`.

## Estructura

```
src/
  app/          Lo común a todas las páginas y, en pages/, las secciones de cada una
  content/      Textos y datos: única fuente
  features/
    building/   Maqueta 3D: lib/ hace los cálculos y scene/ dibuja con Three.js
    tour/       Portada del inicio, recorrido por pisos, ficha, planos y panel del ascensor
    cover/  units/  questions/  related/                  Partes de las páginas interiores
    interiors/  amenities/  location/  contact/  layout/  Partes del inicio y de las demás
  shared/       Botones, imágenes, íconos, enlaces y estilos comunes
security/       Cabeceras de seguridad y su versión para cada hosting
tools/          Generan el modelo, las imágenes y el HTML; no llegan a la página
tests/          Pruebas automáticas
assets/         Imágenes del portafolio y el modelo 3D (.glb, se abre en Blender)
docs/           Imágenes de este documento
```

Cada carpeta de `features/` es una parte de la página. Todas leen los datos de `content/` y las piezas comunes de
`shared/`, que no depende de ninguna.

| Dirección             | Contenido                                                               |
| --------------------- | ----------------------------------------------------------------------- |
| `/`                   | Recorrido 3D por pisos, interiores, zonas comunes, ubicación y contacto |
| `/apartamentos/`      | Los dos apartamentos familiares: planos, pisos, interiores y preguntas  |
| `/apartaestudios/`    | Los tres tipos de apartaestudio: planos, pisos, interiores y preguntas  |
| `/barrio-la-toscana/` | Sitios cercanos con su distancia a pie y mapa                           |

## Cambiar textos y datos

Los datos están en [`src/content/`](src/content):

| Archivo           | Qué tiene                                                                     |
| ----------------- | ----------------------------------------------------------------------------- |
| `project.ts`      | Unidades, áreas, pisos, zonas comunes, teléfonos y punto del mapa             |
| `pages.ts`        | Dirección, título y descripción de cada página, y su mensaje de WhatsApp      |
| `questions.ts`    | Preguntas frecuentes                                                          |
| `neighborhood.ts` | Sitios cercanos, su distancia a pie y la fecha en que se midió en Google Maps |

Los títulos y los párrafos de las páginas interiores están en [`src/app/pages/`](src/app/pages).

La página no muestra precios: si aparece uno, o un servicio que el portafolio no menciona, `npm run build` se detiene y
muestra la frase. Esas reglas están en [`tools/content-rules.ts`](tools/content-rules.ts).

Con los datos de `pages.ts`, [`tools/seo.ts`](tools/seo.ts) escribe lo que leen Google y las redes sociales en cada página,
y el mapa del sitio. Ahí también está el código con que Google comprueba quién es el dueño de la página: si se quita, se
pierde el acceso a Search Console. Las direcciones que no existen muestran [`404.html`](404.html).

El modelo 3D y las imágenes solo se vuelven a generar si cambian los originales, con `npm run imagenes`,
`npm run modelo` y `npm run escenas`, en ese orden. El último usa el Edge o el Chrome instalado; para rehacer solo las
portadas de Apartamentos y Apartaestudios, ejecuta `npm run escenas -- portadas`.

## Publicar

La página está en [toscanaimperial.com.co](https://toscanaimperial.com.co), alojada en Cloudflare. Para publicar un
cambio, ejecuta `npm run deploy`. La primera vez se abre el navegador para que autorices el acceso a tu cuenta.

[`wrangler.json`](wrangler.json) le indica a Cloudflare cómo compilar la página y en qué dominio ponerla. El mismo
dominio va en `.env.production`, para que Google y las redes sociales muestren bien el enlace. No pongas claves en ese
archivo: todo lo que empieza por `VITE_` queda visible en la página.

Para usar otro hosting, ejecuta `npm run build` y sube la página:

| Hosting                               | Qué subir                                                     | Cabeceras de seguridad |
| ------------------------------------- | ------------------------------------------------------------- | ---------------------- |
| Hostinger, cPanel (Apache, LiteSpeed) | El contenido de `dist/` a `public_html`, incluido `.htaccess` | `.htaccess`            |
| Netlify                               | La carpeta `dist/`                                            | `_headers`             |
| Vercel                                | El proyecto completo                                          | `vercel.json`          |

## Seguridad

- **Política de contenido (CSP)** estricta: solo corre código propio, sin código ni estilos incrustados, con Trusted Types.
  Por eso la consola del navegador muestra dos avisos en la página publicada: son el detector de bots y el medidor de
  visitas que Cloudflare agrega por su cuenta, y quedan bloqueados.
- **Cabeceras**: HTTPS obligatorio (HSTS), bloqueo de marcos ajenos, tipos de archivo estrictos y permisos del navegador
  apagados. Se definen una sola vez en [`security/headers.ts`](security/headers.ts).
- **Mapa de Google aislado** en un marco con permisos mínimos. Es el único contenido externo.
- **Sin formularios, claves ni datos personales.** El contacto pasa por WhatsApp o por llamada.
- **Dependencias** con versión fija y sin permiso para ejecutar scripts al instalarse.

## Imágenes y marca

El logo, los planos y las imágenes salen del portafolio comercial del edificio. Este repositorio no incluye una licencia
para reutilizarlos.
