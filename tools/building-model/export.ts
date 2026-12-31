import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { gzipSync } from "node:zlib";
import { Document, NodeIO } from "@gltf-transform/core";
import { KHRMeshQuantization } from "@gltf-transform/extensions";
import sharp from "sharp";
import { type LightMap, ATLAS_WIDTH } from "./bake.ts";
import type { ModuleMesh, Surface } from "./mesh.ts";

const EXTENT = 48;
const UV_STEP = 256;
export const LIGHT_RANGE = [1.6, 2.4, 5] as const;

const clampInt = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, Math.round(v)));

type Packed = Record<
  "position" | "normal" | "uv" | "uv1" | "color" | "_meta" | "index",
  Int16Array | Int8Array | Uint8Array | Uint16Array
>;

function pack(surfaces: Surface[], atlasHeight: number): Packed {
  const count = surfaces.reduce((n, s) => n + s.positions.length / 3, 0);
  if (count > 65535) throw new Error("Un módulo pasó de 65.535 vértices: hay que dividirlo");
  const position = new Int16Array(count * 3);
  const normal = new Int8Array(count * 3);
  const uv = new Int16Array(count * 2);
  const uv1 = new Uint16Array(count * 2);
  const color = new Uint8Array(count * 4);
  const meta = new Uint8Array(count * 4);
  const index: number[] = [];
  let v = 0;
  for (const s of surfaces) {
    const first = v;
    for (let i = 0; i < s.positions.length / 3; i++, v++) {
      for (let k = 0; k < 3; k++) {
        position[v * 3 + k] = clampInt((s.positions[i * 3 + k]! / EXTENT) * 32767, -32767, 32767);
        normal[v * 3 + k] = clampInt(s.normals[i * 3 + k]! * 127, -127, 127);
        color[v * 4 + k] = clampInt(s.style.tint[k]! * 255, 0, 255);
      }
      color[v * 4 + 3] = 255;
      uv[v * 2] = clampInt(s.uvs[i * 2]! * UV_STEP, -32768, 32767);
      uv[v * 2 + 1] = clampInt(s.uvs[i * 2 + 1]! * UV_STEP, -32768, 32767);
      meta[v * 4] = s.style.layer;
      meta[v * 4 + 1] = Math.max(0, s.style.unit);
      meta[v * 4 + 2] = s.style.below ? 1 : 0;
      meta[v * 4 + 3] = (s.style.emissive ? 1 : 0) + (s.style.whole ? 2 : 0);
      if (s.atlas) {
        const a = s.atlas;
        uv1[v * 2] = clampInt(((a.x + 0.5 + (s.chart[i * 2]! / s.w) * (a.w - 1)) / ATLAS_WIDTH) * 65535, 0, 65535);
        uv1[v * 2 + 1] = clampInt(
          ((a.y + 0.5 + (s.chart[i * 2 + 1]! / s.h) * (a.h - 1)) / atlasHeight) * 65535,
          0,
          65535,
        );
      }
    }
    for (const i of s.indices) index.push(first + i);
  }
  return { position, normal, uv, uv1, color, _meta: meta, index: new Uint16Array(index) };
}

const SIZE: Record<keyof Packed, number> = { position: 3, normal: 3, uv: 2, uv1: 2, color: 4, _meta: 4, index: 1 };
const NORMALIZED = new Set<keyof Packed>(["position", "normal", "uv1", "color"]);
const USES: Record<PartName, readonly (keyof Packed)[]> = {
  solid: ["position", "normal", "uv", "uv1", "color", "_meta", "index"],
  glass: ["position", "normal", "index"],
  cap: ["position", "index"],
};
type PartName = "solid" | "glass" | "cap";
type Parts = Partial<Record<PartName, Packed>>;

function toBinary(modules: Record<string, Parts>): Buffer {
  const chunks: Buffer[] = [];
  let offset = 0;
  const describe = (part: PartName, packed: Packed) =>
    Object.fromEntries(
      USES[part].map((name) => {
        const array = packed[name];
        const entry = {
          type: array.constructor.name,
          offset,
          length: array.length,
          size: SIZE[name],
          normalized: NORMALIZED.has(name),
        };
        const padded = Buffer.alloc(Math.ceil(array.byteLength / 4) * 4);
        padded.set(new Uint8Array(array.buffer, array.byteOffset, array.byteLength));
        chunks.push(padded);
        offset += padded.length;
        return [name, entry];
      }),
    );
  const index = {
    scale: EXTENT,
    modules: Object.fromEntries(
      Object.entries(modules).map(([name, parts]) => [
        name,
        Object.fromEntries(
          (Object.entries(parts) as [PartName, Packed][]).map(([part, packed]) => [part, describe(part, packed)]),
        ),
      ]),
    ),
  };
  const json = Buffer.from(JSON.stringify(index));
  const head = Buffer.alloc(4 + Math.ceil(json.length / 4) * 4, " ");
  head.writeUInt32LE(head.length - 4, 0);
  json.copy(head, 4);
  return gzipSync(Buffer.concat([head, ...chunks]), { level: 9 });
}

async function toGltf(modules: Record<string, Parts>): Promise<Uint8Array> {
  const doc = new Document();
  doc.createExtension(KHRMeshQuantization).setRequired(true);
  const buffer = doc.createBuffer();
  const scene = doc.createScene("Toscana Imperial");
  const materials = {
    solid: doc.createMaterial("solido"),
    glass: doc.createMaterial("vidrio").setAlphaMode("BLEND"),
    cap: doc.createMaterial("corte"),
  };
  const semantics = {
    position: "POSITION",
    normal: "NORMAL",
    uv: "TEXCOORD_0",
    uv1: "TEXCOORD_1",
    color: "COLOR_0",
  } as const;
  for (const [name, parts] of Object.entries(modules)) {
    const mesh = doc.createMesh(name);
    for (const [part, packed] of Object.entries(parts) as [PartName, Packed][]) {
      const primitive = doc
        .createPrimitive()
        .setMaterial(materials[part])
        .setIndices(doc.createAccessor("", buffer).setArray(packed.index as Uint16Array<ArrayBuffer>));
      for (const key of ["position", "normal", "uv", "uv1", "color"] as const) {
        primitive.setAttribute(
          semantics[key],
          doc
            .createAccessor("", buffer)
            .setType(`VEC${SIZE[key]}` as "VEC2")
            .setArray(packed[key] as Int16Array<ArrayBuffer>)
            .setNormalized(NORMALIZED.has(key)),
        );
      }
      mesh.addPrimitive(primitive);
    }
    scene.addChild(doc.createNode(name).setScale([EXTENT, EXTENT, EXTENT]).setMesh(mesh));
  }
  return new NodeIO().registerExtensions([KHRMeshQuantization]).writeBinary(doc);
}

export async function exportModel(
  outDir: string,
  sourceDir: string,
  modules: { mesh: ModuleMesh; light: LightMap }[],
): Promise<void> {
  await Promise.all([mkdir(outDir, { recursive: true }), mkdir(sourceDir, { recursive: true })]);
  const parts = Object.fromEntries(
    modules.map(({ mesh, light }): [string, Parts] => [
      mesh.name,
      {
        solid: pack(mesh.solids, light.height),
        ...(mesh.glass.length && { glass: pack(mesh.glass, 1) }),
        ...(mesh.caps.length && { cap: pack(mesh.caps, 1) }),
      },
    ]),
  );

  const images = modules.map(({ mesh, light: { width, height, data } }) => {
    const gray = Buffer.alloc(width * height * 3);
    for (let c = 0; c < 3; c++) {
      for (let i = 0; i < width * height; i++)
        gray[c * width * height + i] = clampInt(
          Math.sqrt(Math.min(1, data[i * 3 + c]! / LIGHT_RANGE[c]!)) * 255,
          0,
          255,
        );
    }
    return sharp(gray, { raw: { width, height: height * 3, channels: 1 } })
      .webp({ quality: 86, effort: 5 })
      .toFile(path.join(outDir, `luz-${mesh.name}.webp`));
  });
  await Promise.all([
    writeFile(path.join(outDir, "edificio.bin"), toBinary(parts)),
    toGltf(parts).then((glb) => writeFile(path.join(sourceDir, "edificio.glb"), glb)),
    ...images,
  ]);
}
