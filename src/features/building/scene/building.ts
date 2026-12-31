import { Group } from "three";
import { clamp, floorPose, nightLight, openLevel, type Stop, sunset } from "../lib/choreography.ts";
import { ROOF_LEVEL, type Zone, ZONE, ZONE_COUNT } from "../lib/floors.ts";
import type { BuildingAssets } from "./assets.ts";
import { createFloor } from "./floor.ts";
import { createSharedUniforms } from "./materials.ts";
import type { SceneState } from "./scene-state.ts";

const LIT = 0.84;
const DIMMED = 0.34;
const UNFOCUSED = 0.28;

export interface Building {
  root: Group;
  update: (delta: number) => boolean;
  dispose: () => void;
}

export function createBuilding(assets: BuildingAssets, stops: readonly Stop[], state: SceneState): Building {
  const shared = createSharedUniforms(assets);
  const floors = Array.from({ length: ROOF_LEVEL }, (_, i) => createFloor(i + 1, assets, shared));
  const root = new Group();
  root.add(...floors.map((floor) => floor.group));

  return {
    root,
    update: (delta) => {
      const open = openLevel(stops, state.progress);
      const top = Math.floor(open + 0.5);
      const ease = state.still ? 1 : 1 - Math.exp(-delta * 5);
      shared.uTime.value += state.still ? 0 : delta;
      shared.uEmber.value = sunset(state.progress, stops.length);
      let moving = false;
      const approach = (values: Float32Array, i: number, target: number): void => {
        const gap = target - values[i]!;
        if (Math.abs(gap) > 0.004) moving = true;
        values[i]! += gap * ease;
      };

      for (const { level, uniforms, place } of floors) {
        place(floorPose(level, open));
        const isOpen = level === top && level < ROOF_LEVEL;
        const switchedOn = clamp(state.intro * 11 - level, 0, 1);
        for (let zone = 0; zone < ZONE_COUNT; zone++) {
          const focused = !isOpen || state.zone === null || zone === state.zone || zone === state.hover;
          const lit = isOpen ? (focused ? LIT : DIMMED) : nightLight(level, zone as Zone);
          approach(uniforms.uLights.value, zone, lit * switchedOn);
          approach(uniforms.uFocus.value, zone, focused || zone === ZONE.common ? 1 : UNFOCUSED);
        }
      }
      for (let i = 1; i < floors.length; i++)
        floors[i]!.uniforms.uLightsBelow.value.set(floors[i - 1]!.uniforms.uLights.value);
      return moving;
    },
    dispose: () => {
      for (const floor of floors) floor.dispose();
    },
  };
}
