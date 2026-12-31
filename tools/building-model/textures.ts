import path from "node:path";
import sharp from "sharp";
import { Layer } from "./mesh.ts";

const SIZE = 512;
export const LAYER_COUNT = 11;

type Pixel = (u: number, v: number, x: number, y: number) => readonly [number, number, number];

const hash = (x: number, y: number, seed: number): number => {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(seed, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const fade = (t: number): number => t * t * (3 - 2 * t);
function noise(x: number, y: number, period: number, seed: number, periodY = period): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const fx = fade(x - xi);
  const fy = fade(y - yi);
  const w = (a: number, p: number): number => ((a % p) + p) % p;
  const a = hash(w(xi, period), w(yi, periodY), seed);
  const b = hash(w(xi + 1, period), w(yi, periodY), seed);
  const c = hash(w(xi, period), w(yi + 1, periodY), seed);
  const d = hash(w(xi + 1, period), w(yi + 1, periodY), seed);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
function fbm(u: number, v: number, cells: number, seed: number, octaves = 4, cellsY = cells): number {
  let sum = 0;
  let amp = 0.5;
  let total = 0;
  for (let o = 0; o < octaves; o++) {
    const k = 2 ** o;
    sum += amp * noise(u * cells * k, v * cellsY * k, cells * k, seed + o * 17, cellsY * k);
    total += amp;
    amp *= 0.5;
  }
  return sum / total;
}
const gray = (v: number): readonly [number, number, number] => [v, v, v];
const mix = (a: number, b: number, t: number): number => a + (b - a) * t;

function ledger(
  rows: number,
  seed: number,
  pieces: number,
  palette: readonly (readonly [number, number, number])[],
): Pixel {
  const cuts = Array.from({ length: rows }, (_row, r) => {
    const n = Math.round((3 + hash(r, 1, seed) * 3) * pieces);
    const at = Array.from({ length: n }, (_, i) => (i + 0.2 + hash(r, i + 5, seed) * 0.6) / n);
    return at.toSorted((a, b) => a - b);
  });
  return (u, v) => {
    const row = Math.floor(v * rows) % rows;
    const fv = v * rows - Math.floor(v * rows);
    const line = cuts[row]!;
    let k = line.findIndex((c) => u < c);
    if (k < 0) k = 0;
    const right = u < line[0]! ? line[0]! : u >= line.at(-1)! ? line[0]! + 1 : line[k]!;
    const left = u < line[0]! ? line.at(-1)! - 1 : u >= line.at(-1)! ? line.at(-1)! : line[k - 1]!;
    const edge = Math.min((u - left) * rows * 1.0, (right - u) * rows * 1.0, fv, 1 - fv);
    const joint = Math.min(1, Math.max(0, (edge - 0.025) / 0.08));
    const tone = palette[Math.floor(hash(row, k, seed + 3) * palette.length)]!;
    const grain = 0.78 + 0.44 * fbm(u, v, 10, seed + 9, 4, 26);
    const relief = 0.86 + 0.22 * (1 - fv);
    const f = mix(0.42, grain * relief, joint);
    return [tone[0] * f, tone[1] * f, tone[2] * f];
  };
}

function ashlar(cells: number, seed: number, palette: readonly (readonly [number, number, number])[]): Pixel {
  const owner = new Int32Array(cells * cells).fill(-1);
  const blocks: { x: number; y: number; w: number; h: number }[] = [];
  const wrap = (v: number): number => v % cells;
  for (let y = 0; y < cells; y++) {
    for (let x = 0; x < cells; x++) {
      if (owner[y * cells + x]! >= 0) continue;
      const wantW = 2 + Math.floor(hash(x, y, seed) * 3);
      const wantH = 1 + Math.floor(hash(x, y, seed + 1) * 2.4);
      let w = 0;
      while (w < wantW && owner[y * cells + wrap(x + w)]! < 0) w++;
      let h = 1;
      const free = (row: number): boolean =>
        Array.from({ length: w }, (_, i) => owner[wrap(row) * cells + wrap(x + i)]!).every((o) => o < 0);
      while (h < wantH && free(y + h)) h++;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) owner[wrap(y + j) * cells + wrap(x + i)] = blocks.length;
      blocks.push({ x, y, w, h });
    }
  }
  return (u, v) => {
    const gx = u * cells;
    const gy = v * cells;
    const id = owner[(Math.floor(gy) % cells) * cells + (Math.floor(gx) % cells)]!;
    const b = blocks[id]!;
    const dx = (gx - b.x + cells) % cells;
    const dy = (gy - b.y + cells) % cells;
    const wobble = (noise(u * 40, v * 40, 40, seed + 5) - 0.5) * 0.12;
    const edge = Math.min(dx, b.w - dx, dy, b.h - dy) + wobble;
    const joint = Math.min(1, Math.max(0, (edge - 0.05) / 0.11));
    const tone = palette[Math.floor(hash(id, 3, seed) * palette.length)]!;
    const f = mix(0.5, 0.8 + 0.34 * fbm(u, v, 9, seed + 9, 5), joint);
    return [tone[0] * f, tone[1] * f, tone[2] * f];
  };
}

function tiles(count: number, seed: number, joint: number, variation: number, vein: number): Pixel {
  return (u, v) => {
    const x = u * count;
    const y = v * count;
    const fx = x - Math.floor(x);
    const fy = y - Math.floor(y);
    const edge = Math.min(fx, 1 - fx, fy, 1 - fy);
    const tone = 1 - variation * hash(Math.floor(x), Math.floor(y), seed);
    const cloud = 1 - vein * Math.abs(fbm(u, v, 5, seed + 4, 5) - 0.5) * 2;
    const g = edge < joint ? 0.7 : 1;
    return gray(tone * cloud * g);
  };
}

const layers: Record<number, Pixel> = {
  [Layer.flat]: () => gray(1),
  [Layer.darkStone]: ledger(22, 11, 0.9, [
    [0.62, 0.47, 0.36],
    [0.55, 0.41, 0.31],
    [0.47, 0.36, 0.29],
    [0.69, 0.54, 0.42],
    [0.53, 0.45, 0.39],
  ]),
  [Layer.lightStone]: ashlar(20, 23, [
    [0.93, 0.79, 0.58],
    [0.86, 0.7, 0.49],
    [0.97, 0.86, 0.68],
    [0.82, 0.66, 0.46],
    [0.91, 0.82, 0.67],
  ]),
  [Layer.porcelain]: tiles(4, 31, 0.006, 0.035, 0.09),
  [Layer.wood]: (u, v) => {
    const planks = 8;
    const p = Math.floor(v * planks);
    const fv = v * planks - p;
    const shift = hash(p, 2, 41);
    const end = Math.abs(((u + shift) % 1) - 0.5);
    const tone = 0.82 + 0.2 * hash(p, Math.floor(u + shift), 43);
    const grain = 0.86 + 0.26 * fbm(u, v, 4, 47, 4, 64);
    const joint = fv < 0.035 || fv > 0.985 || end < 0.003 ? 0.45 : 1;
    return gray(Math.min(1, tone * grain * joint));
  },
  [Layer.bathTile]: tiles(6, 53, 0.022, 0.08, 0.05),
  [Layer.fabric]: (u, v, x, y) =>
    gray(0.9 + ((0.1 * ((x >> 1) + (y >> 1))) % 2) * 0.5 + 0.08 * (fbm(u, v, 24, 61, 3) - 0.5)),
  [Layer.quartz]: (u, v) => {
    const vein = Math.abs(fbm(u, v, 3, 71, 5) - 0.5) * 2;
    return gray(0.99 - 0.16 * Math.max(0, 1 - vein * 14) - 0.03 * fbm(u, v, 40, 73, 2));
  },
  [Layer.paving]: tiles(4, 83, 0.014, 0.12, 0.12),
  [Layer.grass]: (u, v) => {
    const f = 0.55 + 0.75 * fbm(u, v, 26, 91, 4);
    return [f * 0.94, f, f * 0.86];
  },
  [Layer.asphalt]: (u, v, x, y) =>
    gray(0.84 + 0.16 * hash(x, y, 97) * fbm(u, v, 12, 101, 3) + 0.08 * (fbm(u, v, 6, 103, 3) - 0.5)),
};

export async function exportTextures(outDir: string): Promise<void> {
  const data = Buffer.alloc(SIZE * SIZE * LAYER_COUNT * 3);
  for (let layer = 0; layer < LAYER_COUNT; layer++) {
    const pixel = layers[layer]!;
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) {
        const c = pixel((x + 0.5) / SIZE, (y + 0.5) / SIZE, x, y);
        const o = ((layer * SIZE + y) * SIZE + x) * 3;
        for (let k = 0; k < 3; k++) data[o + k] = Math.max(0, Math.min(255, Math.round(c[k]! * 255)));
      }
    }
  }
  await sharp(data, { raw: { width: SIZE, height: SIZE * LAYER_COUNT, channels: 3 } })
    .webp({ quality: 80, effort: 5 })
    .toFile(path.join(outDir, "materiales.webp"));
}
