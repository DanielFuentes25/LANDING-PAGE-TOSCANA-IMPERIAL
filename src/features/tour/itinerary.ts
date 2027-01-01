import type { UnitId } from "@/content/types.ts";
import { units } from "@/content/project.ts";
import type { Shot, Stop } from "@/features/building/lib/choreography.ts";
import { levelY, ROOF_LEVEL } from "@/features/building/lib/floors.ts";

export type Layout = "hero" | "brief" | "card" | "closing";

export interface TourStop extends Stop {
  unit: UnitId | null;
  layout: Layout;
  tallShot: Shot;
  length: "full" | "medium" | "short";
}

export interface Chapter {
  id: string;
  floors: string;
  title: string;
  text: string;
  units: readonly UnitId[];
  stops: readonly TourStop[];
}

const floorShot = (level: number, azimuth: number, pitch = 50, x = 0.6): Shot => ({
  target: [x, levelY(level) + 0.6, 0.2],
  azimuth,
  pitch,
  fit: [26, 16.5],
});
const unitShot = (
  level: number,
  x: number,
  z: number,
  width: number,
  depth: number,
  azimuth: number,
  pitch = 56,
): Shot => ({
  target: [x, levelY(level) + 0.5, z],
  azimuth,
  pitch,
  fit: [width + 1.6, depth + 1.2],
});

interface StopInput {
  level: number;
  unit: UnitId | null;
  shot: Shot;
  tallShot?: Shot;
  layout?: Layout;
  length?: TourStop["length"];
}
const stop = ({ level, unit, shot, tallShot = shot, layout = "card", length = "full" }: StopInput): TourStop => ({
  level,
  unit,
  zone: unit ? units[unit].zone : null,
  shot,
  tallShot,
  layout,
  length,
});

const heroShot: Shot = { target: [0.4, 11.9, 0], azimuth: 31, pitch: -3, fit: [27, 35] };

export const heroStop = stop({
  level: ROOF_LEVEL,
  unit: null,
  layout: "hero",
  shot: heroShot,
  tallShot: { ...heroShot, pitch: 1.5 },
});

export const chapters: readonly Chapter[] = [
  {
    id: "lobby",
    floors: "Primer nivel",
    title: "Lobby y recepción",
    text: "La entrada del edificio, con recepción, ascensor y parqueadero privado. Los apartaestudios no incluyen parqueadero.",
    units: [],
    stops: [
      stop({
        level: 1,
        unit: null,
        layout: "brief",
        shot: { target: [1.6, 0.5, 3], azimuth: 17, pitch: 29, fit: [21, 11] },
        tallShot: { target: [2.6, 0.2, 3.4], azimuth: 14, pitch: 34, fit: [16.5, 13] },
      }),
    ],
  },
  {
    id: "pisos-2-a-5",
    floors: "Pisos 2 a 5",
    title: "Dos apartamentos familiares por piso",
    text: "Un apartamento de 115 m² y uno de 99,82 m² en cada piso, los dos con tres habitaciones.",
    units: ["familiar-115", "familiar-99"],
    stops: [
      stop({
        level: 2,
        unit: "familiar-115",
        length: "medium",
        shot: floorShot(2, 15, 50, 1.6),
        tallShot: unitShot(2, 5.4, 0.2, 12, 11.5, 12),
      }),
      stop({
        level: 3,
        unit: "familiar-99",
        length: "medium",
        shot: floorShot(3, -13, 50, -0.4),
        tallShot: unitShot(3, -5.8, 0.2, 11, 11.4, -10),
      }),
      stop({
        level: 4,
        unit: "familiar-115",
        length: "short",
        shot: floorShot(4, 12, 48, 1.2),
        tallShot: unitShot(4, 5.4, 0.2, 12, 11.5, 14),
      }),
      stop({
        level: 5,
        unit: "familiar-99",
        shot: floorShot(5, -9, 50, -0.2),
        tallShot: unitShot(5, -5.8, 0.2, 11, 11.4, -8),
      }),
    ],
  },
  {
    id: "pisos-6-y-7",
    floors: "Pisos 6 y 7",
    title: "Tres apartaestudios y un apartamento familiar",
    text: "Un apartaestudio de cada tipo y un apartamento de 99,82 m² en cada piso.",
    units: ["estudio-1", "estudio-2", "estudio-3", "familiar-99"],
    stops: [
      stop({
        level: 6,
        unit: "estudio-1",
        length: "medium",
        shot: { ...floorShot(6, 8, 55, 3.2), fit: [18.5, 14] },
        tallShot: unitShot(6, 4.7, 2.6, 9.4, 7, 6),
      }),
      stop({
        level: 6,
        unit: "estudio-2",
        length: "medium",
        shot: { ...floorShot(6, 22, 54, 4), fit: [18.5, 14] },
        tallShot: unitShot(6, 7.6, 0.8, 9, 9, 14),
      }),
      stop({
        level: 7,
        unit: "estudio-3",
        shot: { ...floorShot(7, 4, 56, 3.6), fit: [18.5, 14] },
        tallShot: unitShot(7, 5.8, -2.4, 11.4, 7.5, 4),
      }),
    ],
  },
  {
    id: "piso-8",
    floors: "Último nivel",
    title: "Terraza BBQ, jacuzzi y un apartamento",
    text: "Arriba están la terraza BBQ y la zona de jacuzzi, junto a un apartamento de 99,82 m².",
    units: ["terraza", "familiar-99"],
    stops: [
      stop({
        level: 8,
        unit: "terraza",
        shot: { ...floorShot(8, 24, 40, 1.8), fit: [23.5, 15] },
        tallShot: unitShot(8, 5.6, 0, 10.6, 11, 22, 46),
      }),
    ],
  },
];

export const closingStop = stop({
  level: ROOF_LEVEL,
  unit: null,
  layout: "closing",
  shot: { target: [0.6, 12.2, 0], azimuth: 48, pitch: 13, fit: [27, 36] },
});

export const stops: readonly TourStop[] = [heroStop, ...chapters.flatMap((chapter) => chapter.stops), closingStop];

export const unitAnchor = (unit: UnitId): string => `ver-${unit}`;

export function stopAnchor(current: TourStop): string | undefined {
  const first = stops.find(({ unit }) => unit === current.unit);
  return current.unit && current === first ? unitAnchor(current.unit) : undefined;
}

export function floorRange({ stops: own }: Chapter): string {
  const levels = own.map(({ level }) => level);
  const low = Math.min(...levels);
  const high = Math.max(...levels);
  if (high === 1) return "L";
  return low === high ? String(low) : `${low}–${high}`;
}

export const elevatorButtons = [1, 2, 3, 4, 5, 6, 7, 8].map((level) => ({
  level,
  label: level === 1 ? "L" : String(level),
  name: level === 1 ? "Lobby" : `Piso ${level}`,
  stop: stops.findIndex((s) => s.level === level),
}));
