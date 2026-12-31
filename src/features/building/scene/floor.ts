import { Group, Mesh, type RawShaderMaterial } from "three";
import type { FloorPose } from "../lib/choreography.ts";
import { floorKind, levelY } from "../lib/floors.ts";
import type { BuildingAssets } from "./assets.ts";
import { createFloorMaterials, type FloorUniforms, type SharedUniforms } from "./materials.ts";

export interface Floor {
  level: number;
  group: Group;
  uniforms: FloorUniforms;
  place: (pose: FloorPose) => void;
  dispose: () => void;
}

export function createFloor(level: number, assets: BuildingAssets, shared: SharedUniforms): Floor {
  const module = assets.modules[floorKind(level)];
  const materials = createFloorMaterials(shared, module);
  const group = new Group();
  const add = (geometry: typeof module.solid | null, material: RawShaderMaterial): Mesh | null => {
    if (!geometry) return null;
    const mesh = new Mesh(geometry, material);
    mesh.scale.setScalar(assets.scale);
    mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const depth = add(module.solid, materials.depth)!;
  const solid = add(module.solid, materials.solid)!;
  const cap = add(module.cap, materials.cap);
  const glass = add(module.glass, materials.glass);
  depth.renderOrder = 2;

  return {
    level,
    group,
    uniforms: materials.uniforms,
    place: ({ lift, fade, cut }) => {
      const fading = fade < 0.999;
      group.visible = fade > 0.004;
      group.position.y = levelY(level) + lift;
      materials.uniforms.uCut.value = cut;
      materials.uniforms.uFade.value = fade;
      materials.solid.transparent = materials.cap.transparent = fading;
      materials.solid.alphaToCoverage = !fading;
      depth.visible = fading;
      solid.renderOrder = fading ? 3 : 0;
      if (cap) cap.renderOrder = fading ? 4 : 0;
      if (glass) glass.renderOrder = fading ? 5 : 1;
    },
    dispose: () => {
      for (const material of [materials.depth, materials.solid, materials.cap, materials.glass]) material.dispose();
    },
  };
}
