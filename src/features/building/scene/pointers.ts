import { type PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from "three";
import { openLevel, type Stop } from "../lib/choreography.ts";
import { levelY, ROOF_LEVEL, TOP_FLOOR, type Zone } from "../lib/floors.ts";
import { zoneAt, zoneCenter, zonesOf } from "../lib/zones.ts";
import type { Size } from "./camera-rig.ts";
import type { SceneState } from "./scene-state.ts";

const EYE = 1.3;
const EDGE = 34;

export interface Pointers {
  pick: (x: number, y: number) => Zone | null;
  update: (size: Size) => void;
}

export function createPointers(camera: PerspectiveCamera, stops: readonly Stop[], state: SceneState): Pointers {
  const plane = new Plane(new Vector3(0, 1, 0));
  const ray = new Raycaster();
  const point = new Vector3();
  const screen = new Vector2();
  const centers = new Map<string, readonly [number, number]>();
  for (let level = 2; level <= TOP_FLOOR; level++)
    for (const area of zonesOf(level)) centers.set(`${level}:${area.zone}`, zoneCenter(area));

  return {
    pick: (x, y) => {
      const open = openLevel(stops, state.progress);
      const level = Math.round(open);
      if (level >= ROOF_LEVEL || Math.abs(open - level) > 0.2) return null;
      plane.constant = -(levelY(level) + 0.6);
      ray.setFromCamera(screen.set(x * 2 - 1, 1 - y * 2), camera);
      const hit = ray.ray.intersectPlane(plane, point);
      return hit ? zoneAt(level, hit.x, hit.z) : null;
    },
    update: ({ width, height }) => {
      if (!state.labels) return;
      const level = stops[Math.round(state.progress)]?.level ?? ROOF_LEVEL;
      const near = 1 - Math.min(1, Math.abs(openLevel(stops, state.progress) - level) / 0.25);
      const [left, top, right] = state.frame;
      for (const label of state.labels.children) {
        if (!(label instanceof HTMLElement)) continue;
        const center = centers.get(`${level}:${label.dataset.zone}`);
        let shown = center !== undefined && near > 0.02;
        if (center && shown) {
          point.set(center[0], levelY(level) + EYE, center[1]).project(camera);
          const x = (point.x + 1) / 2;
          const y = (1 - point.y) / 2;
          shown = x > left + EDGE / width && x < right - EDGE / width && y > top - 0.04;
          label.style.opacity = String(near);
          label.style.transform = `translate(-50%, -50%) translate(${x * width}px, ${y * height}px)`;
        }
        label.style.visibility = shown ? "visible" : "hidden";
      }
    },
  };
}
