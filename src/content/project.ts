import { ZONE } from "../features/building/lib/floors.ts";
import type { Amenity, LocationHighlight, Photo, Rooms, Unit, UnitId } from "./types.ts";

export const project = {
  name: "Edificio Toscana Imperial",
  shortName: "Toscana Imperial",
  slogan: { lead: "Toscana Imperial, tu nuevo espacio para vivir.", close: "Una inversión para crecer." },
  motto: ["Vive", "Invierte", "Valoriza"],
  description:
    "Un proyecto residencial exclusivo diseñado con moderna arquitectura, acabados de lujo y espacios pensados para brindar comodidad, valorización y calidad de vida.",
  totals: { units: 17, family: 11, studios: 6 },
  place: { neighborhood: "La Toscana", city: "Sincelejo", department: "Sucre", country: "Colombia" },
} as const;

export const contact = {
  lines: [
    { label: "302 252 3160", e164: "+573022523160" },
    { label: "301 648 7564", e164: "+573016487564" },
  ],
  whatsappE164: "+573016487564",
  greeting: "Hola, vi la página de Toscana Imperial y quiero más información.",
} as const;

export const map = {
  latitude: 9.306463,
  longitude: -75.382747,
  link: "https://maps.app.goo.gl/CLnFmPR5H4F8pFCT8",
} as const;

export const REFERENCE_NOTE = "Imagen de referencia";
export const NO_PARKING_NOTE = "Los apartaestudios no incluyen parqueadero.";

const count = (amount: number, one: string, many: string): string => `${amount} ${amount === 1 ? one : many}`;

const described = (rooms: Rooms): Pick<Unit, "rooms" | "summary"> => ({
  rooms,
  summary: [
    count(rooms.bedrooms, "habitación", "habitaciones"),
    count(rooms.baths, "baño", "baños"),
    ...(rooms.balconies > 0 ? [count(rooms.balconies, "balcón", "balcones")] : []),
  ].join(" · "),
});

const FAMILY_ROOMS: Rooms = { bedrooms: 3, baths: 2, balconies: 2 };
const FAMILY_FEATURES = [
  "sala comedor amplia",
  "cocina integral",
  "zona de labores",
  "2 balcones con excelente vista",
  "espacios modernos y funcionales",
] as const;

export const units: Record<UnitId, Unit> = {
  "familiar-115": {
    id: "familiar-115",
    zone: ZONE.family115,
    kind: "familiar",
    name: "Apartamento familiar",
    label: "115 m²",
    area: "115",
    ...described(FAMILY_ROOMS),
    features: FAMILY_FEATURES,
    note: null,
    plan: {
      image: "plano-115",
      alt: "Plano del apartamento de 115 m²: tres habitaciones, dos baños, sala comedor, cocina con barra, zona de labores y dos balcones.",
      caption: "Apartamento familiar de 115 m²",
    },
    inquiry: "Hola, quiero información del apartamento familiar de 115 m² en Toscana Imperial.",
  },
  "familiar-99": {
    id: "familiar-99",
    zone: ZONE.family99,
    kind: "familiar",
    name: "Apartamento familiar",
    label: "99,82 m²",
    area: "99,82",
    ...described(FAMILY_ROOMS),
    features: FAMILY_FEATURES,
    note: null,
    plan: {
      image: "plano-99",
      alt: "Plano del apartamento de 99,82 m²: tres habitaciones, dos baños, sala comedor, cocina con barra, zona de labores y dos balcones.",
      caption: "Apartamento familiar de 99,82 m²",
    },
    inquiry: "Hola, quiero información del apartamento familiar de 99,82 m² en Toscana Imperial.",
  },
  "estudio-1": {
    id: "estudio-1",
    zone: ZONE.studio1,
    kind: "apartaestudio",
    name: "Apartaestudio Tipo 1",
    label: "Tipo 1",
    area: "28,86",
    ...described({ bedrooms: 1, baths: 1, balconies: 0 }),
    features: ["sala", "cocina", "clóset", "zona de labores"],
    note: "No incluye parqueadero",
    plan: {
      image: "plano-tipo-1",
      alt: "Plano del apartaestudio Tipo 1: una habitación, un baño, sala, cocina, clóset y zona de labores.",
      caption: "Apartaestudio Tipo 1, 28,86 m²",
    },
    inquiry: "Hola, quiero información del apartaestudio Tipo 1 (28,86 m²) en Toscana Imperial.",
  },
  "estudio-2": {
    id: "estudio-2",
    zone: ZONE.studio2,
    kind: "apartaestudio",
    name: "Apartaestudio Tipo 2",
    label: "Tipo 2",
    area: "39,76",
    ...described({ bedrooms: 1, baths: 1, balconies: 2, balconyPlace: "sala y habitación" }),
    features: [
      "habitación con balcón",
      "sala con balcón",
      "cocina",
      "clóset",
      "zona de labores",
      "excelente iluminación",
    ],
    note: "No incluye parqueadero",
    plan: {
      image: "plano-tipo-2",
      alt: "Plano del apartaestudio Tipo 2: una habitación con balcón, sala con balcón, un baño, cocina, clóset y zona de labores.",
      caption: "Apartaestudio Tipo 2, 39,76 m²",
    },
    inquiry: "Hola, quiero información del apartaestudio Tipo 2 (39,76 m²) en Toscana Imperial.",
  },
  "estudio-3": {
    id: "estudio-3",
    zone: ZONE.studio3,
    kind: "apartaestudio",
    name: "Apartaestudio Tipo 3",
    label: "Tipo 3",
    area: "39,33",
    ...described({ bedrooms: 1, baths: 1, balconies: 1, balconyPlace: "sala" }),
    features: ["sala con balcón", "cocina", "clóset", "zona de labores", "diseño moderno y funcional"],
    note: "No incluye parqueadero",
    plan: {
      image: "plano-tipo-3",
      alt: "Plano del apartaestudio Tipo 3: una habitación, un baño, sala con balcón, cocina, clóset y zona de labores.",
      caption: "Apartaestudio Tipo 3, 39,33 m²",
    },
    inquiry: "Hola, quiero información del apartaestudio Tipo 3 (39,33 m²) en Toscana Imperial.",
  },
  terraza: {
    id: "terraza",
    zone: ZONE.terrace,
    kind: "zona-comun",
    name: "Terraza BBQ y jacuzzi",
    label: "Terraza",
    area: null,
    rooms: null,
    summary: "Zona común con vista panorámica",
    features: [],
    note: null,
    plan: {
      image: "plano-terraza",
      alt: "Plano de la terraza: jacuzzi sobre plataforma de madera, asoleadoras, palmeras y un salón cubierto.",
      caption: "Terraza del último nivel",
    },
    inquiry: "Hola, quiero información de Toscana Imperial y sus zonas comunes.",
  },
};

export const interiors: { family: readonly Photo[]; studios: readonly Photo[] } = {
  family: [
    {
      image: "cocina",
      caption: "Cocina integral",
      alt: "Cocina integral con isla de mesón blanco, dos sillas altas y muebles en madera clara.",
    },
    {
      image: "habitacion",
      caption: "Habitación",
      alt: "Habitación con cama doble, lámparas cálidas y salida a un balcón.",
    },
    {
      image: "sala",
      caption: "Sala comedor",
      alt: "Sala comedor con sofá claro, mesa redonda y ventanal de piso a techo hacia el balcón.",
    },
    { image: "bano", caption: "Baño", alt: "Baño con ducha en vidrio, sanitario y mueble de madera con mesón blanco." },
    { image: "balcon", caption: "Balcón", alt: "Balcón con sillón y plantas, con vista de día sobre la ciudad." },
  ],
  studios: [
    {
      image: "apartaestudio-2",
      caption: "Cocina con barra",
      alt: "Apartaestudio con cocina, barra con sillas rojas y sofá gris.",
    },
    {
      image: "apartaestudio-3",
      caption: "Habitación y cocina",
      alt: "Apartaestudio con cama doble, escritorio y cocina al fondo.",
    },
    {
      image: "apartaestudio-1",
      caption: "Habitación",
      alt: "Habitación de apartaestudio con cama doble, escritorio y repisas iluminadas.",
    },
  ],
};

export const amenities: readonly Amenity[] = [
  {
    name: "Zona de jacuzzi",
    detail: "En la terraza, con vista panorámica de Sincelejo.",
    photo: {
      image: "jacuzzi",
      caption: "Zona de jacuzzi",
      alt: "Jacuzzi en la terraza al atardecer, con salas exteriores y palmeras.",
    },
  },
  {
    name: "Terraza BBQ",
    detail: "Para reunirse con la ciudad de fondo.",
    photo: {
      image: "terraza",
      caption: "Terraza BBQ",
      alt: "Terraza con muebles de exterior, plantas y vista abierta sobre la ciudad.",
    },
  },
  {
    name: "Lobby y recepción",
    detail: null,
    photo: {
      image: "recepcion",
      caption: "Lobby y recepción",
      alt: "Recepción con mostrador en piedra clara, madera y luz cálida.",
    },
  },
  {
    name: "Ascensor",
    detail: null,
    photo: { image: "ascensor", caption: "Ascensor", alt: "Una familia sonríe dentro del ascensor del edificio." },
  },
  {
    name: "Parqueadero privado",
    detail: NO_PARKING_NOTE,
    photo: {
      image: "parqueadero",
      caption: "Parqueadero privado",
      alt: "Parqueadero cubierto con varios carros estacionados.",
    },
  },
  {
    name: "Vista panorámica",
    detail: null,
    photo: {
      image: "balcon-noche",
      caption: "Vista panorámica",
      alt: "Balcón de noche con mesa y silla, y la sala iluminada detrás del ventanal.",
    },
  },
  { name: "Salón social", detail: "Un espacio común para celebrar sin salir del edificio.", photo: null },
  { name: "Iluminación y ventilación natural", detail: "Luz de día y aire fresco en los espacios.", photo: null },
];

export const location: { title: string; intro: string; highlights: readonly LocationHighlight[]; aerial: Photo } = {
  title: "Vive cerca de todo lo que necesitas",
  intro: "Toscana Imperial está en el barrio La Toscana, en Sincelejo, con vista panorámica de la ciudad.",
  highlights: [
    { title: "Excelente conectividad", text: "Vías principales de fácil acceso." },
    {
      title: "Cerca de todo",
      text: "A pocos minutos de centros comerciales, supermercados, colegios, parques y zonas recreativas.",
    },
    { title: "Sector residencial", text: "Tranquilo, seguro y de alta valorización." },
  ],
  aerial: {
    image: "vista-aerea",
    caption: "Ilustración del sector",
    alt: "Ilustración aérea del barrio con el edificio junto a la Calle 23D, cerca del Parque Rojo.",
  },
};
