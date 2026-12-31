import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";
import { type ModuleMesh, type Surface, Layer } from "./mesh.ts";
import { type BvhData, buildBvh } from "./ray-tracer.ts";

export interface Placement {
  mesh: ModuleMesh;
  level: number;
  y: number;
}
export interface BakeJob {
  from: number;
  to: number;
  rays: number;
  pass: number;
}
export interface BakeScene {
  bvh: BvhData;
  triAtlas: SharedArrayBuffer;
  triInfo: SharedArrayBuffer;
  triAlbedo: SharedArrayBuffer;
  texels: SharedArrayBuffer;
  texelInfo: SharedArrayBuffer;
  lamps: SharedArrayBuffer;
  lampRange: SharedArrayBuffer;
  direct: SharedArrayBuffer;
  total: SharedArrayBuffer;
  previous: SharedArrayBuffer;
  valid: SharedArrayBuffer;
  atlasWidth: number;
}
export interface LightMap {
  width: number;
  height: number;
  data: Float32Array;
}

export const ATLAS_WIDTH = 1024;

const UNITS = 8;
const LEVELS = 11;
const lampGroup = (level: number, unit: number): number => level * UNITS + Math.max(0, unit);

const LAYER_ALBEDO: Record<number, number> = {
  [Layer.flat]: 1,
  [Layer.darkStone]: 0.2,
  [Layer.lightStone]: 0.42,
  [Layer.porcelain]: 0.92,
  [Layer.wood]: 0.85,
  [Layer.bathTile]: 0.8,
  [Layer.fabric]: 0.92,
  [Layer.quartz]: 0.93,
  [Layer.paving]: 0.85,
  [Layer.grass]: 0.7,
  [Layer.asphalt]: 0.8,
};

export const texelsOf = (s: Surface): [number, number] => [
  Math.max(2, Math.ceil(s.w * s.style.density) + 1),
  Math.max(2, Math.ceil(s.h * s.style.density) + 1),
];

export function packAtlas(surfaces: Surface[]): number {
  const order = surfaces.toSorted((a, b) => texelsOf(b)[1] - texelsOf(a)[1]);
  let x = 0;
  let y = 0;
  let row = 0;
  for (const s of order) {
    const [nx, ny] = texelsOf(s);
    if (nx + 2 > ATLAS_WIDTH) throw new Error(`Carta demasiado ancha: ${nx}`);
    if (x + nx + 2 > ATLAS_WIDTH) {
      x = 0;
      y += row;
      row = 0;
    }
    s.atlas = { x: x + 1, y: y + 1, w: nx, h: ny };
    x += nx + 2;
    row = Math.max(row, ny + 2);
  }
  return Math.ceil((y + row) / 4) * 4;
}

const luminance = ([r, g, b]: readonly [number, number, number]): number => {
  const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
};

export async function bake(
  placements: Placement[],
  quality: { sky: number; bounce: number; bounces: number },
): Promise<Map<ModuleMesh, LightMap>> {
  const modules = [...new Set(placements.map((p) => p.mesh))];
  const heights = modules.map((mesh) => packAtlas(mesh.solids));
  const atlasOffset: number[] = [];
  let atlasTexels = 0;
  for (const h of heights) {
    atlasOffset.push(atlasTexels);
    atlasTexels += h * ATLAS_WIDTH;
  }

  const vertexTotal = placements.reduce((n, p) => n + p.mesh.solids.reduce((k, s) => k + s.positions.length / 3, 0), 0);
  const indexTotal = placements.reduce((n, p) => n + p.mesh.solids.reduce((k, s) => k + s.indices.length, 0), 0);
  const shared = (bytes: number): SharedArrayBuffer => new SharedArrayBuffer(bytes);
  const positions = new Float32Array(vertexTotal * 3);
  const index = new Uint32Array(indexTotal);
  const vertexAtlas = new Float32Array(vertexTotal * 2);
  const vertexGroup = new Int32Array(vertexTotal);
  const vertexSlot = new Int32Array(vertexTotal);
  const vertexTwoSided = new Uint8Array(vertexTotal);
  const vertexAlbedo = new Float32Array(vertexTotal);
  let v = 0;
  let t = 0;
  for (const { mesh, level, y } of placements) {
    const slot = modules.indexOf(mesh);
    for (const s of mesh.solids) {
      const base = v;
      const a = s.atlas!;
      const albedo = Math.min(0.86, luminance(s.style.tint) * (LAYER_ALBEDO[s.style.layer] ?? 0.8));
      const group = lampGroup(s.style.below ? level - 1 : level, s.style.unit);
      for (let i = 0; i < s.positions.length / 3; i++, v++) {
        positions[v * 3] = s.positions[i * 3]!;
        positions[v * 3 + 1] = s.positions[i * 3 + 1]! + y;
        positions[v * 3 + 2] = s.positions[i * 3 + 2]!;
        vertexAtlas[v * 2] = a.x + 0.5 + (s.chart[i * 2]! / s.w) * (a.w - 1);
        vertexAtlas[v * 2 + 1] = a.y + 0.5 + (s.chart[i * 2 + 1]! / s.h) * (a.h - 1);
        vertexGroup[v] = group;
        vertexSlot[v] = slot;
        vertexTwoSided[v] = s.style.twoSided ? 1 : 0;
        vertexAlbedo[v] = albedo;
      }
      for (const i of s.indices) index[t++] = base + i;
    }
  }
  const bvh = buildBvh(positions, index);
  const order = new Uint32Array(bvh.order);
  const scene: BakeScene = {
    bvh,
    triAtlas: shared(order.length * 24),
    triInfo: shared(order.length * 12),
    triAlbedo: shared(order.length * 4),
    texels: shared(0),
    texelInfo: shared(0),
    lamps: shared(0),
    lampRange: shared(LEVELS * UNITS * 8),
    direct: shared(atlasTexels * 12),
    total: shared(atlasTexels * 12),
    previous: shared(atlasTexels * 12),
    valid: shared(atlasTexels),
    atlasWidth: ATLAS_WIDTH,
  };
  const triAtlas = new Float32Array(scene.triAtlas);
  const triInfo = new Int32Array(scene.triInfo);
  const triAlbedo = new Float32Array(scene.triAlbedo);
  order.forEach((source, i) => {
    for (let k = 0; k < 3; k++) {
      const vertex = index[source * 3 + k]!;
      triAtlas[i * 6 + k * 2] = vertexAtlas[vertex * 2]!;
      triAtlas[i * 6 + k * 2 + 1] = vertexAtlas[vertex * 2 + 1]!;
    }
    const first = index[source * 3]!;
    triInfo[i * 3] = vertexGroup[first]!;
    triInfo[i * 3 + 1] = atlasOffset[vertexSlot[first]!]!;
    triInfo[i * 3 + 2] = vertexTwoSided[first]!;
    triAlbedo[i] = vertexAlbedo[first]!;
  });

  const lampList: number[] = [];
  const lampRange = new Int32Array(scene.lampRange);
  for (let level = 0; level < LEVELS; level++) {
    const p = placements.find((q) => q.level === level);
    for (let unit = 0; unit < UNITS; unit++) {
      const group = lampGroup(level, unit);
      lampRange[group * 2] = lampList.length / 6;
      for (const l of p?.mesh.lamps ?? []) {
        if (Math.max(0, l.unit) === unit)
          lampList.push(l.x, l.y + p!.y, l.z, l.power, l.radius, l.y > 2.3 && l.radius < 0.4 ? 1 : 0);
      }
      lampRange[group * 2 + 1] = lampList.length / 6;
    }
  }
  scene.lamps = shared(lampList.length * 4);
  new Float32Array(scene.lamps).set(lampList);

  const pos: number[] = [];
  const info: number[] = [];
  const out = [0, 0, 0, 0, 0, 0];
  modules.forEach((mesh, slot) => {
    const own = placements.filter((p) => p.mesh === mesh);
    const p = own[Math.floor(own.length / 2)]!;
    for (const s of mesh.solids) {
      if (s.style.emissive) continue;
      const a = s.atlas!;
      const group = lampGroup(s.style.below ? p.level - 1 : p.level, s.style.unit);
      for (let j = 0; j < a.h; j++) {
        for (let i = 0; i < a.w; i++) {
          if (!s.sample((i / (a.w - 1)) * s.w, (j / (a.h - 1)) * s.h, out)) continue;
          pos.push(out[0]!, out[1]! + p.y, out[2]!, out[3]!, out[4]!, out[5]!);
          info.push(group, atlasOffset[slot]! + (a.y + j) * ATLAS_WIDTH + a.x + i, s.style.twoSided ? 1 : 0, 0);
        }
      }
    }
  });
  const count = info.length / 4;
  scene.texels = shared(count * 24);
  new Float32Array(scene.texels).set(pos);
  scene.texelInfo = shared(count * 16);
  new Int32Array(scene.texelInfo).set(info);
  console.log(
    `  ${(indexTotal / 3).toLocaleString("es")} triángulos, ${count.toLocaleString("es")} texeles, ${lampList.length / 6} lámparas`,
  );

  const threads = Math.max(1, availableParallelism() - 3);
  const workers = await Promise.all(
    Array.from({ length: threads }, () => {
      const w = new Worker(new URL("./bake-worker.ts", import.meta.url), { workerData: scene });
      return new Promise<Worker>((resolve, reject) => {
        w.once("message", () => resolve(w));
        w.once("error", reject);
      });
    }),
  );
  const run = (pass: number, rays: number): Promise<void> =>
    new Promise((resolve, reject) => {
      const chunk = 1500;
      let next = 0;
      let done = 0;
      const feed = (w: Worker): void => {
        if (next >= count) return;
        const job: BakeJob = { from: next, to: Math.min(count, next + chunk), rays, pass };
        next = job.to;
        w.postMessage(job);
      };
      for (const w of workers) {
        w.removeAllListeners("message");
        w.on("message", (n: number) => {
          done += n;
          if (done >= count) resolve();
          else feed(w);
        });
        w.once("error", reject);
        feed(w);
      }
    });

  const direct = new Float32Array(scene.direct);
  const total = new Float32Array(scene.total);
  const previous = new Float32Array(scene.previous);
  const valid = new Uint8Array(scene.valid);
  let clock = Date.now();
  await run(0, quality.sky);
  console.log(`  luz directa: ${((Date.now() - clock) / 1000).toFixed(1)} s`);
  dilate(direct, valid, heights, atlasOffset, modules);
  const sum = Float32Array.from(direct);
  previous.set(direct);
  for (let n = 1; n <= quality.bounces; n++) {
    clock = Date.now();
    await run(n, quality.bounce);
    dilate(total, valid, heights, atlasOffset, modules);
    for (let i = 0; i < sum.length; i++) sum[i]! += total[i]!;
    previous.set(total);
    console.log(`  rebote ${n}: ${((Date.now() - clock) / 1000).toFixed(1)} s`);
  }
  await Promise.all(workers.map((w) => w.terminate()));

  const result = new Map<ModuleMesh, LightMap>();
  modules.forEach((mesh, slot) => {
    const from = atlasOffset[slot]! * 3;
    const data = sum.slice(from, from + heights[slot]! * ATLAS_WIDTH * 3);
    result.set(mesh, { width: ATLAS_WIDTH, height: heights[slot]!, data: smooth(mesh, data) });
  });
  return result;
}

function dilate(
  data: Float32Array,
  valid: Uint8Array,
  heights: number[],
  offsets: number[],
  modules: ModuleMesh[],
): void {
  modules.forEach((mesh, slot) => {
    const base = offsets[slot]!;
    const H = heights[slot]!;
    const ok = new Uint8Array(H * ATLAS_WIDTH);
    for (let i = 0; i < ok.length; i++) ok[i] = valid[base + i] === 2 ? 1 : 0;
    for (const s of mesh.solids) {
      const { x, y, w, h } = s.atlas!;
      let pending = true;
      for (let round = 0; round < 40 && pending; round++) {
        pending = false;
        const fresh: number[] = [];
        for (let j = y - 1; j <= y + h; j++) {
          for (let i = x - 1; i <= x + w; i++) {
            const k = j * ATLAS_WIDTH + i;
            if (ok[k]) continue;
            let n = 0;
            const acc = [0, 0, 0];
            for (let dj = -1; dj <= 1; dj++) {
              for (let di = -1; di <= 1; di++) {
                const jj = j + dj;
                const ii = i + di;
                if (jj < y - 1 || jj > y + h || ii < x - 1 || ii > x + w) continue;
                const q = jj * ATLAS_WIDTH + ii;
                if (!ok[q]) continue;
                n++;
                for (let c = 0; c < 3; c++) acc[c]! += data[(base + q) * 3 + c]!;
              }
            }
            if (!n) {
              pending = true;
              continue;
            }
            for (let c = 0; c < 3; c++) data[(base + k) * 3 + c] = acc[c]! / n;
            fresh.push(k);
          }
        }
        for (const k of fresh) ok[k] = 1;
        if (!fresh.length) break;
      }
    }
  });
}

function smooth(mesh: ModuleMesh, data: Float32Array): Float32Array {
  const out = Float32Array.from(data);
  for (const s of mesh.solids) {
    const { x, y, w, h } = s.atlas!;
    if (w < 5 || h < 5) continue;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        for (let c = 0; c < 3; c++) {
          let acc = 0;
          let weight = 0;
          for (let dj = -1; dj <= 1; dj++) {
            for (let di = -1; di <= 1; di++) {
              const jj = Math.max(y, Math.min(y + h - 1, j + dj));
              const ii = Math.max(x, Math.min(x + w - 1, i + di));
              const k = (dj === 0 ? 2 : 1) * (di === 0 ? 2 : 1);
              acc += data[(jj * ATLAS_WIDTH + ii) * 3 + c]! * k;
              weight += k;
            }
          }
          out[(j * ATLAS_WIDTH + i) * 3 + c] = acc / weight;
        }
      }
    }
  }
  return out;
}
