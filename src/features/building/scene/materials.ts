import { Color, DoubleSide, GLSL3, type IUniform, RawShaderMaterial } from "three";
import { ZONE_COUNT } from "../lib/floors.ts";
import type { BuildingAssets, ModuleAssets } from "./assets.ts";
import { capFragment, capVertex, glassFragment, glassVertex, solidFragment, solidVertex } from "./shaders.ts";

export const createSharedUniforms = (assets: BuildingAssets) => ({
  uScale: { value: assets.scale },
  uMaterials: { value: assets.materials },
  uTime: { value: 0 },
  uSky: { value: new Color(0.078, 0.172, 0.3) },
  uWarm: { value: new Color(0.95, 0.52, 0.205) },
  uLamp: { value: new Color(0.9, 0.7, 0.465) },
  uEmber: { value: 0.3 },
});
export type SharedUniforms = ReturnType<typeof createSharedUniforms>;

export interface FloorUniforms {
  uCut: IUniform<number>;
  uFade: IUniform<number>;
  uLights: IUniform<Float32Array>;
  uLightsBelow: IUniform<Float32Array>;
  uFocus: IUniform<Float32Array>;
}
export interface FloorMaterials {
  uniforms: FloorUniforms;
  solid: RawShaderMaterial;
  depth: RawShaderMaterial;
  glass: RawShaderMaterial;
  cap: RawShaderMaterial;
}

export function createFloorMaterials(shared: SharedUniforms, module: ModuleAssets): FloorMaterials {
  const uniforms: FloorUniforms = {
    uCut: { value: 99 },
    uFade: { value: 1 },
    uLights: { value: new Float32Array(ZONE_COUNT).fill(1) },
    uLightsBelow: { value: new Float32Array(ZONE_COUNT).fill(1) },
    uFocus: { value: new Float32Array(ZONE_COUNT).fill(1) },
  };
  const all = { ...shared, ...uniforms };
  const solid = {
    glslVersion: GLSL3,
    vertexShader: solidVertex,
    fragmentShader: solidFragment,
    uniforms: { ...all, uLight: { value: module.light } },
    side: DoubleSide,
  } as const;
  return {
    uniforms,
    solid: new RawShaderMaterial(solid),
    depth: new RawShaderMaterial({ ...solid, transparent: true, colorWrite: false }),
    glass: new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: glassVertex,
      fragmentShader: glassFragment,
      uniforms: all,
      side: DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
    cap: new RawShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: capVertex,
      fragmentShader: capFragment,
      uniforms: all,
      side: DoubleSide,
    }),
  };
}
