import { METERS_PER_PX, mx, mz } from "./scale.ts";
import { type LayerId, type ModuleMesh, type SurfaceStyle, type Vec3, Layer, hex } from "./mesh.ts";
import type { Rect } from "./floor-grid.ts";

export type Side = "l" | "r" | "k" | "f";

const C = {
  white: hex("#f4efe6"),
  linen: hex("#e3d8c5"),
  oat: hex("#c9b99f"),
  taupe: hex("#8f8070"),
  navy: hex("#17385a"),
  sky: hex("#8fb0c8"),
  brass: hex("#c39a4c"),
  walnut: hex("#6a4631"),
  oak: hex("#b98f61"),
  charcoal: hex("#292c31"),
  steel: hex("#b9bec4"),
  black: hex("#15171a"),
  clay: hex("#a4694a"),
  pot: hex("#d9d2c6"),
  leaf: hex("#4e7142"),
  leafDark: hex("#3a5a37"),
  porcelain: hex("#f7f5f0"),
};

export class Furnisher {
  private readonly mesh: ModuleMesh;
  private readonly unit: number;

  constructor(mesh: ModuleMesh, unit: number) {
    this.mesh = mesh;
    this.unit = unit;
  }

  private s(tint: SurfaceStyle["tint"], layer: LayerId = Layer.flat, density = 11): SurfaceStyle {
    return { tint, layer, density, unit: this.unit };
  }

  private block([x0, y0, x1, y1]: Rect, a: number, b: number, style: SurfaceStyle, inset = 0, skip = "b"): void {
    this.mesh.box(mx(x0) + inset, mx(x1) - inset, a, b, mz(y0) + inset, mz(y1) - inset, style, skip);
  }

  private along([x0, y0, x1, y1]: Rect, head: Side, from: number, to: number): Rect {
    const lx = x1 - x0;
    const ly = y1 - y0;
    if (head === "l") return [x0 + lx * from, y0, x0 + lx * to, y1];
    if (head === "r") return [x1 - lx * to, y0, x1 - lx * from, y1];
    if (head === "k") return [x0, y0 + ly * from, x1, y0 + ly * to];
    return [x0, y1 - ly * to, x1, y1 - ly * from];
  }

  private across([x0, y0, x1, y1]: Rect, head: Side, from: number, to: number): Rect {
    if (head === "l" || head === "r") return [x0, y0 + (y1 - y0) * from, x1, y0 + (y1 - y0) * to];
    return [x0 + (x1 - x0) * from, y0, x0 + (x1 - x0) * to, y1];
  }

  rug(rect: Rect, tint = C.linen): void {
    this.block(rect, 0.006, 0.022, this.s(tint, Layer.fabric, 12));
  }

  bed(
    rect: Rect,
    head: Side,
    { double = false, accent = C.navy }: { double?: boolean; accent?: SurfaceStyle["tint"] } = {},
  ): void {
    this.block(this.along(rect, head, 0.03, 1), 0.06, 0.28, this.s(C.walnut, Layer.wood));
    this.block(this.along(rect, head, 0.04, 0.985), 0.28, 0.5, this.s(C.white, Layer.fabric), 0.02);
    this.block(this.along(rect, head, 0.33, 1), 0.3, 0.55, this.s(C.linen, Layer.fabric), -0.015);
    this.block(this.along(rect, head, 0.3, 0.38), 0.5, 0.575, this.s(C.white, Layer.fabric), 0.0);
    this.block(this.along(rect, head, 0.7, 0.88), 0.32, 0.568, this.s(accent, Layer.fabric), -0.028);
    const pillows = double
      ? [
          [0.05, 0.48],
          [0.52, 0.95],
        ]
      : [[0.14, 0.86]];
    for (const [a, b] of pillows) {
      this.block(
        this.across(this.along(rect, head, 0.075, 0.2), head, a!, b!),
        0.5,
        0.67,
        this.s(C.white, Layer.fabric),
        0.02,
      );
      this.block(
        this.across(this.along(rect, head, 0.17, 0.27), head, a! + 0.05, b! - 0.05),
        0.5,
        0.63,
        this.s(C.oat, Layer.fabric),
        0.02,
      );
    }
    if (double)
      this.block(
        this.across(this.along(rect, head, 0.25, 0.32), head, 0.34, 0.66),
        0.5,
        0.61,
        this.s(accent, Layer.fabric),
        0.01,
      );
    this.block(this.along(rect, head, -0.005, 0.045), 0, 1.02, this.s(C.taupe, Layer.fabric), -0.01);
  }

  nightstand(rect: Rect, light = true): void {
    this.block(rect, 0.08, 0.5, this.s(C.oak, Layer.wood), 0.015);
    if (!light) return;
    const cx = mx((rect[0] + rect[2]) / 2);
    const cz = mz((rect[1] + rect[3]) / 2);
    this.mesh.cylinder(cx, cz, 0.045, 0.5, 0.66, 6, this.s(C.brass, Layer.flat, 6), "tb");
    this.mesh.cylinder(
      cx,
      cz,
      0.1,
      0.64,
      0.86,
      10,
      { ...this.s(hex("#ffe3b4"), Layer.flat, 4), emissive: true },
      "",
      0.07,
    );
    this.mesh.lamp(cx, 0.98, cz, this.unit, 0.32, 0.12);
  }

  wardrobe(rect: Rect, height = 2.35): void {
    this.block(rect, 0, height, this.s(C.oak, Layer.wood, 9));
  }

  shelf(rect: Rect): void {
    this.block(rect, 0, 0.9, this.s(C.walnut, Layer.wood, 9));
    this.block(rect, 0.9, 1.12, this.s(C.oat, Layer.fabric, 9), 0.05);
  }

  sofa(rect: Rect, back: Side, tint = C.linen, accent = C.navy): void {
    const seat = this.s(tint, Layer.fabric);
    this.block(rect, 0.1, 0.36, seat);
    this.block(this.along(rect, back, 0, 0.26), 0.36, 0.78, seat);
    for (const [a, b] of [
      [0, 0.09],
      [0.91, 1],
    ] as const)
      this.block(this.across(rect, back, a, b), 0.36, 0.58, seat);
    const long = Math.max(rect[2] - rect[0], rect[3] - rect[1]);
    const n = long > 70 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = 0.095 + (0.81 * i) / n;
      const b = 0.095 + (0.81 * (i + 1)) / n;
      this.block(this.across(this.along(rect, back, 0.27, 1), back, a, b), 0.36, 0.46, seat, 0.012);
      this.block(this.across(this.along(rect, back, 0.24, 0.4), back, a, b), 0.46, 0.72, seat, 0.012);
    }
    this.block(
      this.across(this.along(rect, back, 0.38, 0.52), back, 0.12, 0.28),
      0.46,
      0.68,
      this.s(accent, Layer.fabric),
      0.01,
    );
    this.block(
      this.across(this.along(rect, back, 0.38, 0.52), back, 0.74, 0.88),
      0.46,
      0.66,
      this.s(C.brass, Layer.fabric),
      0.01,
    );
  }

  armchair(rect: Rect, back: Side, tint = C.navy): void {
    const seat = this.s(tint, Layer.fabric);
    this.block(rect, 0.12, 0.4, seat, 0.02);
    this.block(this.along(rect, back, 0, 0.24), 0.4, 0.8, seat, 0.02);
    for (const [a, b] of [
      [0, 0.16],
      [0.84, 1],
    ] as const)
      this.block(this.across(rect, back, a, b), 0.4, 0.58, seat, 0.02);
    this.block(
      this.across(this.along(rect, back, 0.22, 0.5), back, 0.28, 0.72),
      0.4,
      0.64,
      this.s(C.white, Layer.fabric),
      0.02,
    );
  }

  coffeeTable(rect: Rect): void {
    this.block(rect, 0.34, 0.39, this.s(C.oak, Layer.wood));
    this.block(rect, 0, 0.34, this.s(C.charcoal), 0.14);
    const [x0, y0, x1, y1] = rect;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    this.block([cx - 7, cy - 4, cx + 2, cy + 4], 0.39, 0.425, this.s(C.white));
    this.mesh.cylinder(mx(cx + 6), mz(cy), 0.05, 0.39, 0.52, 8, this.s(C.brass, Layer.flat, 8));
  }

  roundTable(px: number, py: number, r = 0.33): void {
    this.mesh.cylinder(mx(px), mz(py), r, 0.7, 0.74, 18, this.s(C.white));
    this.mesh.cylinder(mx(px), mz(py), 0.05, 0, 0.7, 6, this.s(C.charcoal, Layer.flat, 6), "tb");
    this.mesh.cylinder(mx(px), mz(py), 0.06, 0.74, 0.88, 8, this.s(C.brass, Layer.flat, 8));
  }

  chair(rect: Rect, back: Side, tint = C.oat): void {
    this.block(rect, 0.4, 0.47, this.s(tint, Layer.fabric), 0.02);
    this.block(this.along(rect, back, 0, 0.18), 0.47, 0.86, this.s(tint, Layer.fabric), 0.02);
    this.block(rect, 0, 0.4, this.s(C.walnut, Layer.wood, 6), 0.09);
  }

  dining(table: Rect, chairs: readonly (readonly [Rect, Side])[]): void {
    this.block(table, 0.71, 0.755, this.s(C.walnut, Layer.wood, 14));
    this.block(table, 0, 0.71, this.s(C.charcoal), 0.24);
    for (const [r, side] of chairs) this.chair(r, side);
    const cx = (table[0] + table[2]) / 2;
    const cy = (table[1] + table[3]) / 2;
    this.mesh.cylinder(mx(cx), mz(cy), 0.055, 0.755, 0.95, 9, this.s(C.brass, Layer.flat, 8), "b", 0.075);
    this.leaves(mx(cx), 0.93, mz(cy), 0.2, 9, C.leaf);
    const vertical = table[3] - table[1] > table[2] - table[0];
    for (const d of [-15, 0, 15]) this.pendant(vertical ? cx : cx + d, vertical ? cy + d : cy);
  }

  pendant(px: number, py: number): void {
    const x = mx(px);
    const z = mz(py);
    this.mesh.cylinder(x, z, 0.012, 1.85, 2.65, 4, this.s(C.charcoal, Layer.flat, 3), "tb");
    this.mesh.cylinder(x, z, 0.13, 1.66, 1.85, 10, this.s(C.brass, Layer.flat, 6), "b", 0.05);
    this.mesh.lamp(x, 1.62, z, this.unit, 0.75, 0.16);
  }

  counter(rect: Rect, tint = C.white): void {
    this.block(rect, 0.08, 0.86, this.s(tint, Layer.flat, 9));
    this.block(rect, 0.86, 0.905, this.s(C.white, Layer.quartz, 14), -0.012);
  }

  sink(rect: Rect): void {
    this.block(rect, 0.9, 0.912, this.s(C.steel), 0.02);
    this.block(rect, 0.9, 0.916, this.s(C.charcoal), 0.06);
  }

  stove(rect: Rect): void {
    this.block(rect, 0.9, 0.918, this.s(C.black), 0.02);
    const [x0, y0, x1, y1] = rect;
    for (const [a, b] of [
      [0.28, 0.28],
      [0.72, 0.28],
      [0.28, 0.72],
      [0.72, 0.72],
    ] as const) {
      this.mesh.cylinder(
        mx(x0 + (x1 - x0) * a),
        mz(y0 + (y1 - y0) * b),
        0.065,
        0.918,
        0.924,
        10,
        this.s(C.clay, Layer.flat, 6),
      );
    }
  }

  fridge(rect: Rect): void {
    this.block(rect, 0.03, 1.8, this.s(C.steel, Layer.flat, 8), 0.02);
  }

  bar(rect: Rect, stools: readonly (readonly [number, number])[]): void {
    this.block(rect, 0.98, 1.03, this.s(C.oak, Layer.wood, 14));
    this.block(rect, 0, 0.98, this.s(C.white, Layer.flat, 8), 0.09);
    for (const [px, py] of stools) {
      this.mesh.cylinder(mx(px), mz(py), 0.17, 0.66, 0.73, 12, this.s(C.navy, Layer.fabric));
      this.mesh.cylinder(mx(px), mz(py), 0.025, 0, 0.66, 5, this.s(C.brass, Layer.flat, 5), "tb");
    }
  }

  vanity(rect: Rect): void {
    this.block(rect, 0.3, 0.8, this.s(C.oak, Layer.wood, 9), 0.01);
    this.block(rect, 0.8, 0.84, this.s(C.white, Layer.quartz, 12));
    const [x0, y0, x1, y1] = rect;
    this.mesh.cylinder(mx((x0 + x1) / 2), mz((y0 + y1) / 2), 0.15, 0.84, 0.9, 12, this.s(C.porcelain, Layer.flat, 10));
  }

  toilet(rect: Rect, back: Side): void {
    this.block(this.along(rect, back, 0, 0.3), 0.3, 0.78, this.s(C.porcelain), 0.02);
    const seat = this.along(rect, back, 0.25, 1);
    const w = ((seat[2] - seat[0]) * METERS_PER_PX) / 2;
    const d = ((seat[3] - seat[1]) * METERS_PER_PX) / 2;
    const cx = mx((seat[0] + seat[2]) / 2);
    const cz = mz((seat[1] + seat[3]) / 2);
    this.mesh.ellipsoid(cx, 0.24, cz, w * 0.96, 0.2, d * 0.96, 12, this.s(C.porcelain, Layer.flat, 7));
  }

  shower(rect: Rect, glass: readonly [number, number, number, number]): void {
    this.block(rect, 0.004, 0.02, this.s(hex("#aeb4ba"), Layer.bathTile, 10), 0.02);
    const [ax, ay, bx, by] = glass;
    const n: Vec3 = ay === by ? [0, 0, 1] : [1, 0, 0];
    this.mesh.wallFace(
      [mx(ax), mz(ay)],
      [mx(bx), mz(by)],
      0.02,
      2,
      n,
      { tint: [0.8, 0.9, 0.93], unit: this.unit },
      this.mesh.glass,
    );
  }

  washer(rect: Rect): void {
    this.block(rect, 0.03, 0.88, this.s(C.porcelain, Layer.flat, 9), 0.015);
    const [x0, y0, x1, y1] = rect;
    this.mesh.cylinder(mx((x0 + x1) / 2), mz((y0 + y1) / 2), 0.2, 0.88, 0.9, 14, this.s(C.steel, Layer.flat, 8));
  }

  laundrySink(rect: Rect): void {
    this.block(rect, 0, 0.84, this.s(C.white, Layer.quartz, 9));
    this.block(rect, 0.835, 0.846, this.s(C.sky), 0.07);
  }

  tv(rect: Rect, wall: Side): void {
    this.block(rect, 0.18, 0.5, this.s(C.walnut, Layer.wood, 9));
    const back = this.along(rect, wall, 0.02, 0.2);
    this.block(this.across(back, wall, 0.12, 0.88), 0.72, 1.45, this.s(C.black, Layer.flat, 6));
  }

  desk(rect: Rect): void {
    this.block(rect, 0.71, 0.75, this.s(C.oak, Layer.wood, 12));
    this.block(rect, 0, 0.71, this.s(C.white, Layer.flat, 7), 0.12);
  }

  plant(px: number, py: number, size = 1): void {
    const x = mx(px);
    const z = mz(py);
    this.mesh.whole = true;
    this.mesh.cylinder(x, z, 0.13 * size, 0, 0.32 * size, 10, this.s(C.pot, Layer.flat, 9), "b", 0.18 * size);
    this.leaves(x, 0.3 * size, z, 0.52 * size, 16, C.leaf);
    this.mesh.whole = false;
  }

  leaves(x: number, y: number, z: number, length: number, count: number, tint: SurfaceStyle["tint"]): void {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + x * 7;
      const lift = 0.55 + 0.45 * ((i * 0.618) % 1);
      const c = Math.cos(a);
      const sn = Math.sin(a);
      const w = length * 0.075;
      this.mesh.patch(
        (s, t) => {
          const out = length * t * (1.05 - lift * 0.45);
          const up = length * lift * 1.5 * (t - t * t * 0.62);
          const half = (s - 0.5) * 2 * w * Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.9));
          return [x + c * out - sn * half, y + up, z + sn * out + c * half];
        },
        1,
        3,
        w * 2,
        length,
        { tint: i % 3 ? tint : C.leafDark, unit: this.unit, density: 7, twoSided: true },
      );
    }
  }

  palm(px: number, py: number, height = 2.6, spread = 1.35): void {
    const x = mx(px);
    const z = mz(py);
    this.mesh.whole = true;
    this.mesh.cylinder(x, z, 0.32, 0, 0.42, 12, this.s(C.pot, Layer.flat, 9), "b", 0.38);
    this.mesh.cylinder(x, z, 0.085, 0.4, height - 0.1, 7, this.s(C.taupe, Layer.fabric, 7), "tb", 0.06);
    const fronds = 15;
    for (let i = 0; i < fronds; i++) {
      const a = i * 2.39996;
      const lift = 0.25 + 0.75 * ((i * 0.618) % 1);
      const c = Math.cos(a);
      const s = Math.sin(a);
      const spine = (t: number): Vec3 => {
        const out = spread * t * (0.82 + 0.18 * (1 - lift));
        const up = spread * (lift * 0.95 * t - 0.98 * t * t * (1.05 - lift * 0.35));
        return [x + c * out, height + up, z + s * out];
      };
      const leaflets = 9;
      for (let k = 1; k <= leaflets; k++) {
        const t = k / (leaflets + 0.4);
        const base = spine(t);
        const len = spread * 0.36 * Math.sin(Math.PI * (0.16 + 0.8 * t));
        for (const side of [-1, 1]) {
          const tip: Vec3 = [
            base[0] - s * side * len + c * len * 0.62,
            base[1] - len * 0.42,
            base[2] + c * side * len + s * len * 0.62,
          ];
          const w = 0.028;
          const p0: Vec3 = [base[0] - c * w, base[1], base[2] - s * w];
          const p1: Vec3 = [base[0] + c * w, base[1], base[2] + s * w];
          const e1: Vec3 = [p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]];
          const e2: Vec3 = [tip[0] - p0[0], tip[1] - p0[1], tip[2] - p0[2]];
          const n: Vec3 = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
          const flip = n[1] < 0 ? -1 : 1;
          this.mesh.polygon([p0, p1, tip], [n[0] * flip, n[1] * flip, n[2] * flip], {
            tint: (i + k) % 3 ? C.leaf : C.leafDark,
            unit: this.unit,
            density: 3,
            twoSided: true,
          });
        }
      }
    }
    this.mesh.whole = false;
  }

  lounger(px: number, py: number, angle: number): void {
    const x = mx(px);
    const z = mz(py);
    this.mesh.rotatedBox(x, z, 0.62, 1.75, 0.16, 0.26, angle, this.s(C.walnut, Layer.wood));
    const shift = 0.2;
    const cx = x - Math.sin(angle) * shift;
    const cz = z + Math.cos(angle) * shift;
    this.mesh.rotatedBox(cx, cz, 0.54, 1.22, 0.26, 0.35, angle, this.s(C.white, Layer.fabric));
    const hx = x + Math.sin(angle) * 0.62;
    const hz = z - Math.cos(angle) * 0.62;
    this.mesh.rotatedBox(hx, hz, 0.54, 0.44, 0.26, 0.56, angle, this.s(C.white, Layer.fabric));
    this.mesh.rotatedBox(hx, hz, 0.4, 0.18, 0.56, 0.62, angle, this.s(C.navy, Layer.fabric));
  }

  ceilingLights(rect: Rect, nx: number, ny: number, power = 2.1, y = 2.58): void {
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) {
        const px = rect[0] + ((rect[2] - rect[0]) * (i + 0.5)) / nx;
        const py = rect[1] + ((rect[3] - rect[1]) * (j + 0.5)) / ny;
        this.mesh.lamp(mx(px), y, mz(py), this.unit, power, 0.22);
      }
    }
  }
}
