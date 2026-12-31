import { parentPort, workerData } from "node:worker_threads";
import type { BakeJob, BakeScene } from "./bake.ts";
import { RayTracer } from "./ray-tracer.ts";

const scene = workerData as BakeScene;
const tracer = new RayTracer(scene.bvh);
const triangles = new Float32Array(scene.bvh.triangles);
const triAtlas = new Float32Array(scene.triAtlas);
const triInfo = new Int32Array(scene.triInfo);
const triAlbedo = new Float32Array(scene.triAlbedo);
const texels = new Float32Array(scene.texels);
const texelInfo = new Int32Array(scene.texelInfo);
const lamps = new Float32Array(scene.lamps);
const lampRange = new Int32Array(scene.lampRange);
const direct = new Float32Array(scene.direct);
const total = new Float32Array(scene.total);
const previous = new Float32Array(scene.previous);
const valid = new Uint8Array(scene.valid);
const { atlasWidth } = scene;

let seed = 1;
const random = (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const WARM_X = -0.985;
const WARM_Z = -0.17;
const WARM_GAIN = 3.4;
const GOLDEN = 0.6180339887;
const LAMP_SAMPLES = 4;

function bakeTexel(i: number, rays: number, pass: number): void {
  const px = texels[i * 6]!;
  const py = texels[i * 6 + 1]!;
  const pz = texels[i * 6 + 2]!;
  let nx = texels[i * 6 + 3]!;
  let ny = texels[i * 6 + 4]!;
  let nz = texels[i * 6 + 5]!;
  const lampGroup = texelInfo[i * 4]!;
  const target = texelInfo[i * 4 + 1]!;
  const sides = texelInfo[i * 4 + 2] === 1 ? 2 : 1;
  if (pass > 0 && valid[target] !== 2) return;
  seed = (i * 7919 + pass * 104729) | 0;
  let r = 0;
  let g = 0;
  let b = 0;
  let back = 0;

  for (let side = 0; side < sides; side++) {
    if (side === 1) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const ox = px + nx * 0.012;
    const oy = py + ny * 0.012;
    const oz = pz + nz * 0.012;
    const s = nz >= 0 ? 1 : -1;
    const q = -1 / (s + nz);
    const m = nx * ny * q;
    const tx = 1 + s * nx * nx * q;
    const ty = s * m;
    const tz = -s * nx;
    const sx = m;
    const sy = s + ny * ny * q;
    const sz = -ny;
    const spin = random();
    const shift = random();

    for (let k = 0; k < rays; k++) {
      const w = (k + shift) / rays;
      const phi = 2 * Math.PI * ((k * GOLDEN + spin) % 1);
      const rad = Math.sqrt(w);
      const a = rad * Math.cos(phi);
      const c = rad * Math.sin(phi);
      const h = Math.sqrt(Math.max(0, 1 - w));
      const dx = tx * a + sx * c + nx * h;
      const dy = ty * a + sy * c + ny * h;
      const dz = tz * a + sz * c + nz * h;
      const hit = tracer.cast(ox, oy, oz, dx, dy, dz, 200, false);
      if (hit < 0) {
        if (pass > 0) continue;
        if (dy < -0.02) {
          r += 0.16;
          g += 0.05;
          continue;
        }
        r += 0.72 + 0.28 * dy;
        const flat = Math.sqrt(dx * dx + dz * dz) || 1;
        const toward = Math.max(0, (dx * WARM_X + dz * WARM_Z) / flat);
        const e = Math.max(0, dy) / 0.42;
        g += WARM_GAIN * Math.exp(-e * e) * (0.1 + 0.9 * toward * toward);
        continue;
      }
      if (pass === 0) {
        if (triInfo[hit * 3 + 2] !== 1) {
          const o = hit * 9;
          const e1x = triangles[o + 3]!;
          const e1y = triangles[o + 4]!;
          const e1z = triangles[o + 5]!;
          const e2x = triangles[o + 6]!;
          const e2y = triangles[o + 7]!;
          const e2z = triangles[o + 8]!;
          if ((e1y * e2z - e1z * e2y) * dx + (e1z * e2x - e1x * e2z) * dy + (e1x * e2y - e1y * e2x) * dz > 0) back++;
        }
        if (k === 23 && back > 14) {
          valid[target] = 1;
          return;
        }
        continue;
      }
      const beta = tracer.u;
      const gamma = tracer.v;
      const alpha = 1 - beta - gamma;
      const o = hit * 6;
      const ux = triAtlas[o]! * alpha + triAtlas[o + 2]! * beta + triAtlas[o + 4]! * gamma;
      const uy = triAtlas[o + 1]! * alpha + triAtlas[o + 3]! * beta + triAtlas[o + 5]! * gamma;
      const at = (triInfo[hit * 3 + 1]! + Math.floor(uy) * atlasWidth + Math.floor(ux)) * 3;
      const albedo = triAlbedo[hit]!;
      r += previous[at]! * albedo;
      g += previous[at + 1]! * albedo;
      if (triInfo[hit * 3] === lampGroup) b += previous[at + 2]! * albedo;
    }

    if (pass > 0) continue;
    const to = lampRange[lampGroup * 2 + 1]!;
    for (let l = lampRange[lampGroup * 2]!; l < to; l++) {
      const radius = lamps[l * 6 + 4]!;
      const cx = lamps[l * 6]! - ox;
      const cy = lamps[l * 6 + 1]! - oy;
      const cz = lamps[l * 6 + 2]! - oz;
      if (cx * cx + cy * cy + cz * cz > 60 || cx * nx + cy * ny + cz * nz < -radius) continue;
      const ceiling = lamps[l * 6 + 5] === 1;
      let sum = 0;
      for (let n = 0; n < LAMP_SAMPLES; n++) {
        const ang = (n + random()) * (Math.PI / 2);
        const rr = radius * Math.sqrt((n % 2 ? 0.75 : 0.25) + (random() - 0.5) * 0.4);
        const vx = cx + Math.cos(ang) * rr;
        const vz = cz + Math.sin(ang) * rr;
        const d2 = Math.max(0.1, vx * vx + cy * cy + vz * vz);
        const d = Math.sqrt(d2);
        const cosS = (vx * nx + cy * ny + vz * nz) / d;
        if (cosS <= 0) continue;
        const shape = ceiling ? Math.max(0, cy / d) : 0.42 + 0.2 * Math.abs(cy / d);
        if (shape <= 0) continue;
        if (tracer.cast(ox, oy, oz, vx / d, cy / d, vz / d, d - 0.02, true) >= 0) continue;
        sum += (cosS * shape) / d2;
      }
      b += (sum / LAMP_SAMPLES) * lamps[l * 6 + 3]! * rays;
    }
  }
  const n = rays * sides;
  const out = pass === 0 ? direct : total;
  out[target * 3] = r / n;
  out[target * 3 + 1] = g / n;
  out[target * 3 + 2] = b / n;
  if (pass === 0) valid[target] = back / n > 0.22 ? 1 : 2;
}

parentPort!.on("message", (job: BakeJob) => {
  for (let i = job.from; i < job.to; i++) bakeTexel(i, job.rays, job.pass);
  parentPort!.postMessage(job.to - job.from);
});
parentPort!.postMessage("listo");
