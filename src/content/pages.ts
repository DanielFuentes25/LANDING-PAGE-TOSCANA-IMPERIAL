import { contact, project } from "./project.ts";

export type PagePath = "/" | "/apartamentos/" | "/apartaestudios/" | "/barrio-la-toscana/";

export interface Page {
  path: PagePath;
  name: string;
  menuName: string;
  title: string;
  description: string;
  message: string;
}

const { name, shortName, totals, place } = project;
const PLACE = `el barrio ${place.neighborhood}, ${place.city}`;

export const pages: readonly Page[] = [
  {
    path: "/",
    name: "Inicio",
    menuName: "Inicio",
    title: `${shortName} | Proyecto de vivienda en ${place.city}`,
    description: `Edificio residencial en ${PLACE}: ${totals.family} apartamentos familiares y ${totals.studios} apartaestudios para vivir o invertir. Recorre los pisos en 3D.`,
    message: contact.greeting,
  },
  {
    path: "/apartamentos/",
    name: "Apartamentos",
    menuName: "Apartamentos",
    title: `Apartamentos en venta en ${place.city} | ${shortName}`,
    description: `Apartamentos de 3 habitaciones en ${PLACE}: 115 y 99,82 m², con 2 baños y 2 balcones. Mira los planos, los pisos y agenda tu visita.`,
    message: `Hola, vi los apartamentos de ${shortName} en la página y quiero más información.`,
  },
  {
    path: "/apartaestudios/",
    name: "Apartaestudios",
    menuName: "Apartaestudios",
    title: `Apartaestudios en venta en ${place.city} | ${shortName}`,
    description: `Tres tipos de apartaestudio en ${PLACE}: de 28,86 a 39,76 m², en los pisos 6 y 7. Compara los planos y pregunta por el tuyo.`,
    message: `Hola, vi los apartaestudios de ${shortName} en la página y quiero más información.`,
  },
  {
    path: "/barrio-la-toscana/",
    name: `Barrio ${place.neighborhood}`,
    menuName: "El barrio",
    title: `Vivir en el barrio ${place.neighborhood}, ${place.city} | ${shortName}`,
    description: `Qué queda cerca del ${name}, en ${PLACE}: colegios, centros comerciales y parques, con su distancia a pie.`,
    message: `Hola, quiero saber más de la ubicación de ${shortName}, en el barrio ${place.neighborhood}.`,
  },
];

export function pageAt(pathname: string): Page {
  const path = pathname.replace(/\/?(index\.html)?$/, "/");
  return pages.find((page) => page.path === path) ?? pages[0]!;
}
