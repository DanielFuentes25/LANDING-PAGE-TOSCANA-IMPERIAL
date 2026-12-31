import areas from "../data/unit-areas.json";
import { type FloorKind, floorKind, type Zone } from "./floors.ts";

export interface ZoneArea {
  zone: Zone;
  outline: readonly (readonly [number, number])[];
}

const byFloor = areas as unknown as Partial<Record<FloorKind, { unit: Zone; outline: [number, number][] }[]>>;

export const zonesOf = (level: number): readonly ZoneArea[] =>
  (byFloor[floorKind(level)] ?? []).map(({ unit, outline }) => ({ zone: unit, outline }));

export function insideOutline(outline: ZoneArea["outline"], x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
    const [xi, zi] = outline[i]!;
    const [xj, zj] = outline[j]!;
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

export const zoneAt = (level: number, x: number, z: number): Zone | null =>
  zonesOf(level).find(({ outline }) => insideOutline(outline, x, z))?.zone ?? null;

export function zoneCenter({ outline }: ZoneArea): readonly [number, number] {
  const xs = outline.map(([x]) => x);
  const zs = outline.map(([, z]) => z);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
}
