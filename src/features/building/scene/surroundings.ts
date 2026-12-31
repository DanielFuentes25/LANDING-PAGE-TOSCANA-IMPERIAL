import {
  BackSide,
  BoxGeometry,
  GLSL3,
  Group,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  Mesh,
  PlaneGeometry,
  RawShaderMaterial,
  SphereGeometry,
} from "three";
import { mix, openLevel, smooth, type Stop, sunset } from "../lib/choreography.ts";
import { ROOF_LEVEL } from "../lib/floors.ts";
import type { SceneState } from "./scene-state.ts";
import { cityFragment, cityVertex, skyFragment, skyVertex } from "./shaders.ts";

function sequence(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

interface House {
  offset: [number, number, number];
  size: [number, number, number];
  turn: number;
}

function neighborhood(): House[] {
  const random = sequence(7);
  const houses: House[] = [];
  for (let row = -9; row <= 9; row++) {
    for (let col = -11; col <= 11; col++) {
      const x = col * 11.5 + (random() - 0.5) * 3;
      const z = 5 + row * 14 + (row > 0 ? 12 : -4) + (random() - 0.5) * 2.4;
      const nearLot = Math.abs(x) < 23 && z > -20 && z < 22;
      const front = z > 12 && Math.abs(x) < 70;
      const street = Math.abs(((z + 200) % 42) - 12) < 3;
      const away = Math.hypot(x, z);
      if (nearLot || front || street || random() < 0.1 || away > 128) continue;
      const tall = away > 55 && random() < 0.1 ? 2.4 : 1;
      const height = (3 + random() * 3.4) * tall;
      houses.push({
        offset: [x, -1.8, z],
        size: [6.5 + random() * 4.2, height, 7.5 + random() * 4],
        turn: (random() - 0.5) * 0.05,
      });
    }
  }
  return houses;
}

function instanced(base: BoxGeometry | PlaneGeometry, houses: House[]): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry();
  geometry.index = base.index;
  geometry.setAttribute("position", base.getAttribute("position"));
  geometry.setAttribute("normal", base.getAttribute("normal"));
  geometry.setAttribute("aOffset", new InstancedBufferAttribute(new Float32Array(houses.flatMap((h) => h.offset)), 3));
  geometry.setAttribute("aSize", new InstancedBufferAttribute(new Float32Array(houses.flatMap((h) => h.size)), 3));
  geometry.setAttribute(
    "aTurn",
    new InstancedBufferAttribute(new Float32Array(houses.flatMap((h, i) => [h.turn, (i * 0.61803) % 1])), 2),
  );
  geometry.instanceCount = houses.length;
  return geometry;
}

export interface Surroundings {
  root: Group;
  update: () => void;
  dispose: () => void;
}

export function createSurroundings(stops: readonly Stop[], state: SceneState): Surroundings {
  const ember = { value: 0 };
  const windows = { value: 1 };
  const sky = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: BackSide,
    depthWrite: false,
    uniforms: { uEmber: ember },
  });
  const city = new RawShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: cityVertex,
    fragmentShader: cityFragment,
    uniforms: { uCity: windows, uEmber: ember },
  });
  const box = new BoxGeometry(1, 1, 1);
  box.translate(0, 0.5, 0);
  const plane = new PlaneGeometry(1, 1);
  plane.rotateX(-Math.PI / 2);
  const dome = new Mesh(new SphereGeometry(1, 24, 16), sky);
  dome.renderOrder = 1;
  const meshes = [
    dome,
    new Mesh(instanced(plane, [{ offset: [0, -3, 0], size: [600, 1, 600], turn: 0 }]), city),
    new Mesh(instanced(box, neighborhood()), city),
  ];
  const root = new Group();
  for (const mesh of meshes) mesh.frustumCulled = false;
  root.add(...meshes);

  return {
    root,
    update: () => {
      windows.value = mix(0.3, 1, smooth(openLevel(stops, state.progress) - ROOF_LEVEL + 1));
      ember.value = sunset(state.progress, stops.length);
    },
    dispose: () => {
      for (const mesh of meshes) mesh.geometry.dispose();
      sky.dispose();
      city.dispose();
    },
  };
}
