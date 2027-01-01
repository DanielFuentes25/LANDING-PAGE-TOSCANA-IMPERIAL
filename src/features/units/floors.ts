import type { UnitId } from "@/content/types.ts";
import { chapters, unitAnchor } from "@/features/tour/itinerary.ts";

export interface BuildingFloor {
  level: number;
  units: readonly UnitId[];
}

const familyFirst = (a: UnitId, b: UnitId): number => Number(b === "familiar-99") - Number(a === "familiar-99");

export const buildingFloors: readonly BuildingFloor[] = chapters
  .flatMap(({ units, stops }) =>
    [...new Set(stops.map(({ level }) => level))].map((level) => ({ level, units: units.toSorted(familyFirst) })),
  )
  .toReversed();

export function floorsOf(unit: UnitId): string {
  const levels = buildingFloors.filter(({ units }) => units.includes(unit)).map(({ level }) => level);
  const [low, high] = [Math.min(...levels), Math.max(...levels)];
  return high - low === 1 ? `${low} y ${high}` : `${low} a ${high}`;
}

export const tourLink = (unit: UnitId): string => `/#${unitAnchor(unit)}`;
