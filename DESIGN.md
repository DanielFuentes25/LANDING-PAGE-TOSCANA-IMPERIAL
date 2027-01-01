# Diseño de la landing de Toscana Imperial

## Idea

La página es **la maqueta iluminada de una sala de ventas, recorrida como un ascensor**. El edificio
aparece al anochecer, se abre piso por piso mientras la persona baja, y las luces se encienden en el
apartamento que está mirando. El oro de la marca no es un adorno: dibuja el plano (la parte superior
de los muros cortados) y marca el piso en el que estás.

Referencias y qué se tomó de cada una:

| Referencia             | Qué se aprendió                                                           |
| ---------------------- | ------------------------------------------------------------------------- |
| shadcnspace, hero 85   | La torre en 3D responde al desplazamiento y siempre dice en qué nivel vas |
| The Residence          | Edificio de noche; cada piso se ilumina y se puede entrar a él            |
| Latchkey (funky-aside) | Las ventanas encendidas son la forma de elegir una unidad                 |

No se copiaron textos, imágenes ni composiciones de esas páginas.

## Color

| Token          | Valor     | Papel                                            |
| -------------- | --------- | ------------------------------------------------ |
| `--night`      | `#041E35` | Fondo principal y cielo del 3D                   |
| `--deep`       | `#011A31` | Tarjetas y bloques sobre el fondo                |
| `--ink`        | `#010F1E` | Pie de página y lo más oscuro                    |
| `--gold`       | `#CBA150` | Botón principal, líneas, piso activo             |
| `--gold-light` | `#ECCB84` | Oro para texto grande y cifras sobre azul        |
| `--gold-dark`  | `#7D5714` | Oro para texto sobre fondo claro (contraste 6:1) |
| `--paper`      | `#F7F7F8` | Secciones claras                                 |
| `--white`      | `#FFFFFF` | Texto sobre azul                                 |

`#CBA150` no se usa en texto pequeño sobre blanco. El verde de WhatsApp (`#25D366`) solo aparece en el
botón flotante. Los colores verde, naranja y rojo del portafolio quedan para los planos.

## Tipografía

Outfit Variable, servida desde el propio sitio (sustituye a Noir Pro, que necesita licencia web).
La letra gótica solo existe dentro del logo.

| Uso                     | Tamaño                                         | Peso |
| ----------------------- | ---------------------------------------------- | ---- |
| Portada                 | 46 a 100 px                                    | 250  |
| Título de sección       | 36 a 68 px                                     | 270  |
| Cifra de área y de piso | 64 a 120 px                                    | 200  |
| Título de tarjeta       | 22 a 26 px                                     | 400  |
| Texto                   | 17 px, 1,6 de interlínea, máximo 62 caracteres | 350  |
| Nota                    | 14 px                                          | 400  |

Sin rótulos en mayúsculas espaciadas encima de los títulos, sin degradados en el texto y sin emojis.

## Forma y espacio

- Escala de espacios de 8 px. Secciones: 96 a 176 px arriba y abajo. Ancho máximo: 1240 px.
- **Esquina de marca**: dos esquinas opuestas muy redondeadas y las otras dos casi rectas, como los
  paneles del portafolio (`--corner`). La usan las tarjetas, las fotos y el mapa.
- Botones en forma de cápsula. Sin sombras decorativas: la profundidad la da la luz del 3D.

## Composición del recorrido

El edificio nunca queda debajo del texto: la página mide el espacio que dejan libre la ficha y la
botonera, y la cámara encuadra la maqueta en él.

| Pantalla                             | Texto                    | Botonera                     |
| ------------------------------------ | ------------------------ | ---------------------------- |
| Ancha (computador, tableta acostada) | A la izquierda           | En columna, a la derecha     |
| Vertical (celular, tableta)          | Abajo                    | En fila, arriba              |
| Celular acostado                     | A la izquierda, compacto | En fila, arriba a la derecha |

Las alturas de pantalla usan `--screen`, no `100svh`. Para leer la página, Google la abre en una ventana de celular y la
estira a varios miles de píxeles de alto: con `100svh`, la portada crecía con ella y Google solo veía el logo y el cielo.
`--screen` tiene un tope según el ancho, que ninguna pantalla real alcanza.

## Páginas interiores

Apartamentos, Apartaestudios y Barrio La Toscana responden a lo que la gente escribe en Google. Cada una se entiende sin
haber pasado por el inicio y siempre ofrece volver a la maqueta, en el piso que corresponde.

- **Portada**: el título es la búsqueda, con el lugar en oro. A la derecha va la maqueta abierta en un piso de esa
  página, que se funde con el fondo. En tabletas y celulares, la imagen va arriba.
- **Planos a la misma escala**: los anchos de las columnas salen del área publicada de cada unidad, así un apartaestudio
  más grande también se ve más grande. Si cambia un plano, hay que recalcularlos en `UnitSheets.module.css`.
- **Diagrama de pisos**: el edificio en corte, del último nivel al lobby. El oro marca dónde están las unidades de la
  página, igual que la luz en la maqueta.
- **Sitios cercanos**: la distancia es la cifra grande, porque es lo que se busca. Se mide caminando, no en línea recta,
  y la nota dice la fuente y la fecha.

## Maqueta 3D

- Está trazada sobre los planos de las páginas 6 a 9 del portafolio. Los apartaestudios siguen la numeración de la
  página 9: el Tipo 1 es el compacto sin balcón (28,86 m²) y el Tipo 3, el alargado con balcón (39,33 m²).
- Los planos no traen cotas. La escala sale de comparar el área dibujada del apartamento de 115 m² con su área
  publicada: es una aproximación, no una medida de obra.
- Los pisos 2 a 5 son la misma pieza repetida, igual que el 6 y el 7.
- La zona de servicio detrás del lobby no está en los planos y por eso se muestra cubierta. Las casas de alrededor son
  ilustrativas.
- La luz se calcula al generar el modelo y se guarda en imágenes; en pantalla solo se combina.
- Solo se dibuja mientras está a la vista. Si el equipo no alcanza a mover los cuadros a tiempo, baja la resolución.

Estos valores están en dos lugares y deben cambiar juntos:

| Valor                            | Archivos                                                                                |
| -------------------------------- | --------------------------------------------------------------------------------------- |
| Alturas de los pisos             | `tools/building-model/scale.ts` y `src/features/building/lib/floors.ts`                 |
| Número de cada zona              | `Unit` en `tools/building-model/plans.ts` y `ZONE` en `lib/floors.ts`                   |
| Orden de las texturas            | `Layer` en `tools/building-model/mesh.ts` y `TILES` en `scene/shaders.ts`               |
| Intensidad máxima de la luz      | `LIGHT_RANGE` en `tools/building-model/export.ts` y `solidFragment` en `shaders.ts`     |
| Desde cuándo la pantalla es alta | `TALL_SCREEN` en `src/shared/hooks/use-media-query.ts` y las hojas de estilo de `tour/` |

## Componentes

- **Panel de ascensor**: placa de latón con los botones L, 2 a 8. El botón encendido es el piso abierto.
- **Tarjeta de piso**: número de piso, selector de unidad, área en grande, distribución y plano.
- **Visor de planos**: ventana con el plano original del portafolio.
- **Pie de página**: marca, contacto, directorio de pisos y secciones, con una franja legal debajo sobre las mismas
  columnas. El directorio va del último nivel al lobby, como el tablero de la entrada de un edificio.
- **Botón flotante de WhatsApp**: siempre abajo a la derecha. Su mensaje cambia según lo que se esté viendo.
- **Ventana de llamada**: la abre “Llámanos”, desde el contacto, el menú o el pie de página, y deja escoger a cuál de los
  dos números llamar. Como el visor de planos, se cierra con la X, con Escape o al tocar afuera. De tocar afuera se
  encarga `useCloseOutside`, porque `closedby="any"` no funciona en Safari anterior a 27.3 y en Chrome anterior a 154
  deja pasar el toque a lo que está detrás.

## Imagen

- Todas las fotos vienen del portafolio y llevan el texto “Imagen de referencia”.
- El 3D es una recreación ilustrativa hecha sobre los planos; se avisa en pantalla.
- El logo es siempre el archivo original.

## Movimiento

- El movimiento importante lo maneja la persona al bajar: los pisos se levantan y aterrizan.
- Fuera del 3D, solo cambios de estado de 180 a 320 ms.
- Con “reducir movimiento” activado, el edificio pasa de un piso a otro sin animación.
