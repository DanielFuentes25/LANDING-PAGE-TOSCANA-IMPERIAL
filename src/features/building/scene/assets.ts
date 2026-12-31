import {
  BufferAttribute,
  BufferGeometry,
  DataArrayTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  NoColorSpace,
  RedFormat,
  RepeatWrapping,
  type Texture,
  TextureLoader,
} from "three";
import modelUrl from "@/assets/modelo/edificio.bin?url";
import lobbyLight from "@/assets/modelo/luz-base.webp?url";
import roofLight from "@/assets/modelo/luz-cubierta.webp?url";
import studiosLight from "@/assets/modelo/luz-estudios.webp?url";
import familyLight from "@/assets/modelo/luz-familiar.webp?url";
import terraceLight from "@/assets/modelo/luz-terraza.webp?url";
import materialsUrl from "@/assets/modelo/materiales.webp?url";
import type { FloorKind } from "../lib/floors.ts";

const LAYER_SIZE = 512;
const LAYER_COUNT = 11;

const SOURCES: Record<FloorKind, { name: string; light: string }> = {
  lobby: { name: "base", light: lobbyLight },
  family: { name: "familiar", light: familyLight },
  studios: { name: "estudios", light: studiosLight },
  terrace: { name: "terraza", light: terraceLight },
  roof: { name: "cubierta", light: roofLight },
};

export interface ModuleAssets {
  solid: BufferGeometry;
  glass: BufferGeometry | null;
  cap: BufferGeometry | null;
  light: Texture;
}
export interface BuildingAssets {
  modules: Record<FloorKind, ModuleAssets>;
  materials: DataArrayTexture;
  scale: number;
}

const ARRAYS = { Int8Array, Uint8Array, Int16Array, Uint16Array } as const;
interface ArrayEntry {
  type: keyof typeof ARRAYS;
  offset: number;
  length: number;
  size: number;
  normalized: boolean;
}
interface ModelIndex {
  scale: number;
  modules: Record<string, Partial<Record<"solid" | "glass" | "cap", Record<string, ArrayEntry>>>>;
}

async function loadModel(): Promise<{
  index: ModelIndex;
  geometry: (arrays: Record<string, ArrayEntry> | undefined) => BufferGeometry | null;
}> {
  const response = await fetch(modelUrl);
  if (!response.ok || !response.body) throw new Error(`No se pudo descargar el modelo (${response.status})`);
  const data = await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  const headLength = new DataView(data).getUint32(0, true);
  const index = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, headLength))) as ModelIndex;
  const attribute = ({ type, offset, length, size, normalized }: ArrayEntry): BufferAttribute =>
    new BufferAttribute(new ARRAYS[type](data, 4 + headLength + offset, length), size, normalized);
  const geometry = (arrays: Record<string, ArrayEntry> | undefined): BufferGeometry | null => {
    if (!arrays) return null;
    const result = new BufferGeometry();
    for (const [name, entry] of Object.entries(arrays)) {
      if (name === "index") result.setIndex(attribute(entry));
      else result.setAttribute(name, attribute(entry));
    }
    return result;
  };
  return { index, geometry };
}

async function loadLight(url: string): Promise<Texture> {
  const texture = await new TextureLoader().loadAsync(url);
  texture.flipY = false;
  texture.format = RedFormat;
  texture.colorSpace = NoColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = LinearFilter;
  return texture;
}

async function loadMaterials(): Promise<DataArrayTexture> {
  const { image } = await new TextureLoader().loadAsync(materialsUrl);
  const canvas = document.createElement("canvas");
  canvas.width = LAYER_SIZE;
  canvas.height = LAYER_SIZE * LAYER_COUNT;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("No se pudo preparar la textura de materiales");
  context.drawImage(image as HTMLImageElement, 0, 0);
  const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
  const texture = new DataArrayTexture(new Uint8Array(data.buffer), LAYER_SIZE, LAYER_SIZE, LAYER_COUNT);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

async function load(): Promise<BuildingAssets> {
  const kinds = Object.keys(SOURCES) as FloorKind[];
  const [{ index, geometry }, materials, ...lights] = await Promise.all([
    loadModel(),
    loadMaterials(),
    ...kinds.map((kind) => loadLight(SOURCES[kind].light)),
  ]);
  const modules = {} as Record<FloorKind, ModuleAssets>;
  kinds.forEach((kind, i) => {
    const parts = index.modules[SOURCES[kind].name];
    const solid = geometry(parts?.solid);
    if (!solid) throw new Error(`El modelo no trae el módulo ${SOURCES[kind].name}`);
    modules[kind] = { solid, glass: geometry(parts?.glass), cap: geometry(parts?.cap), light: lights[i]! };
  });
  return { modules, materials, scale: index.scale };
}

let pending: Promise<BuildingAssets> | null = null;

export function loadBuilding(): Promise<BuildingAssets> {
  pending ??= load().catch((error: unknown) => {
    pending = null;
    throw error;
  });
  return pending;
}
