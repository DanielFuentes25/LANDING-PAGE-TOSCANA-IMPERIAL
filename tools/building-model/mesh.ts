import { ShapeUtils, Vector2 } from "three";

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];
export type Rgb = [number, number, number];

export const Layer = {
  flat: 0,
  darkStone: 1,
  lightStone: 2,
  porcelain: 3,
  wood: 4,
  bathTile: 5,
  fabric: 6,
  quartz: 7,
  paving: 8,
  grass: 9,
  asphalt: 10,
} as const;
export type LayerId = (typeof Layer)[keyof typeof Layer];

export interface SurfaceStyle {
  tint: Rgb;
  layer?: LayerId;
  density?: number;
  unit?: number;
  below?: boolean;
  emissive?: boolean;
  twoSided?: boolean;
  whole?: boolean;
}

export interface Surface {
  positions: number[];
  normals: number[];
  uvs: number[];
  chart: number[];
  indices: number[];
  w: number;
  h: number;
  style: Required<SurfaceStyle>;
  sample(a: number, b: number, out: number[]): boolean;
  atlas?: { x: number; y: number; w: number; h: number };
}

export interface Lamp {
  x: number;
  y: number;
  z: number;
  unit: number;
  power: number;
  radius: number;
}

const DEFAULTS = {
  layer: Layer.flat,
  density: 10,
  unit: -1,
  below: false,
  emissive: false,
  twoSided: false,
  whole: false,
} as const;

export const hex = (value: string): Rgb => {
  const n = Number.parseInt(value.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];
const norm = (a: Vec3): Vec3 => {
  const l = Math.hypot(...a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

function insidePolygon(poly: Vec2[], x: number, y: number, margin: number): boolean {
  let inside = false;
  let near = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    const dx = xj - xi;
    const dy = yj - yi;
    const t = Math.max(0, Math.min(1, ((x - xi) * dx + (y - yi) * dy) / (dx * dx + dy * dy || 1)));
    if (Math.hypot(x - xi - t * dx, y - yi - t * dy) < margin) near = true;
  }
  return inside || near;
}

export class ModuleMesh {
  readonly name: string;
  readonly solids: Surface[] = [];
  readonly glass: Surface[] = [];
  readonly caps: Surface[] = [];
  readonly lamps: Lamp[] = [];
  whole = false;

  constructor(name: string) {
    this.name = name;
  }

  polygon(points: Vec3[], normal: Vec3, style: SurfaceStyle, target: Surface[] = this.solids): void {
    const n = norm(normal);
    const vertical = Math.abs(n[1]) < 0.9;
    const u: Vec3 = vertical ? norm(cross([0, 1, 0], n)) : [1, 0, 0];
    const v: Vec3 = cross(n, u);
    let loop = points;
    let flat: Vec2[] = loop.map((p) => [dot(p, u), dot(p, v)]);
    const signed = flat.reduce((s, [x, y], i) => {
      const [a, b] = flat[(i + 1) % flat.length]!;
      return s + x * b - a * y;
    }, 0);
    if (signed < 0) {
      loop = loop.toReversed();
      flat = flat.toReversed();
    }
    const minU = Math.min(...flat.map((p) => p[0]));
    const minV = Math.min(...flat.map((p) => p[1]));
    const w = Math.max(...flat.map((p) => p[0])) - minU;
    const h = Math.max(...flat.map((p) => p[1])) - minV;
    if (w < 1e-4 || h < 1e-4) return;
    const local: Vec2[] = flat.map(([a, b]) => [a - minU, b - minV]);
    const d = dot(loop[0]!, n);
    const indices =
      loop.length === 4 && isConvex(local)
        ? [0, 1, 2, 0, 2, 3]
        : ShapeUtils.triangulateShape(
            local.map(([a, b]) => new Vector2(a, b)),
            [],
          ).flat();
    const full = { ...DEFAULTS, whole: this.whole, ...style };
    const margin = 1.6 / full.density;
    target.push({
      positions: loop.flat(),
      normals: loop.flatMap(() => n),
      uvs: flat.flat(),
      chart: local.flat(),
      indices,
      w,
      h,
      style: full,
      sample(a, b, out) {
        const ca = Math.max(0.004, Math.min(w - 0.004, a));
        const cb = Math.max(0.004, Math.min(h - 0.004, b));
        for (let k = 0; k < 3; k++) {
          out[k] = u[k]! * (ca + minU) + v[k]! * (cb + minV) + n[k]! * d;
          out[k + 3] = n[k]!;
        }
        return local.length === 4 || insidePolygon(local, ca, cb, margin);
      },
    });
  }

  patch(
    fn: (s: number, t: number) => Vec3,
    nu: number,
    nv: number,
    w: number,
    h: number,
    style: SurfaceStyle,
    flip = false,
  ): void {
    const full = { ...DEFAULTS, whole: this.whole, ...style };
    const e = 1e-3;
    const normalAt = (s: number, t: number): Vec3 => {
      const s0 = Math.max(0, s - e);
      const s1 = Math.min(1, s + e);
      const t0 = Math.max(0, t - e);
      const t1 = Math.min(1, t + e);
      const n = norm(cross(sub(fn(s1, t), fn(s0, t)), sub(fn(s, t1), fn(s, t0))));
      return flip ? [-n[0], -n[1], -n[2]] : n;
    };
    const surface: Surface = {
      positions: [],
      normals: [],
      uvs: [],
      chart: [],
      indices: [],
      w,
      h,
      style: full,
      sample(a, b, out) {
        const s = Math.max(0.002, Math.min(0.998, a / w));
        const t = Math.max(0.002, Math.min(0.998, b / h));
        const p = fn(s, t);
        const n = normalAt(s, t);
        for (let k = 0; k < 3; k++) {
          out[k] = p[k]!;
          out[k + 3] = n[k]!;
        }
        return true;
      },
    };
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const s = i / nu;
        const t = j / nv;
        const tn = Math.max(0.02, Math.min(0.98, t));
        surface.positions.push(...fn(s, t));
        surface.normals.push(...normalAt(s, tn));
        surface.uvs.push(s * w, t * h);
        surface.chart.push(s * w, t * h);
      }
    }
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i;
        const b = a + 1;
        const c = a + nu + 1;
        const dd = c + 1;
        if (flip) surface.indices.push(a, c, b, b, c, dd);
        else surface.indices.push(a, b, c, b, dd, c);
      }
    }
    this.solids.push(surface);
  }

  wallFace(
    a: Vec2,
    b: Vec2,
    y0: number,
    y1: number,
    n: Vec3,
    style: SurfaceStyle,
    target: Surface[] = this.solids,
  ): void {
    this.polygon(
      [
        [a[0], y0, a[1]],
        [b[0], y0, b[1]],
        [b[0], y1, b[1]],
        [a[0], y1, a[1]],
      ],
      n,
      style,
      target,
    );
  }

  prism(
    outline: Vec2[],
    y0: number,
    y1: number,
    style: SurfaceStyle,
    skip = "b",
    topStyle: SurfaceStyle = style,
  ): void {
    const area = outline.reduce((s, [x, z], i) => {
      const [a, b] = outline[(i + 1) % outline.length]!;
      return s + x * b - a * z;
    }, 0);
    const pts = area > 0 ? outline : outline.toReversed();
    pts.forEach((a, i) => {
      const b = pts[(i + 1) % pts.length]!;
      const dx = b[0] - a[0];
      const dz = b[1] - a[1];
      if (Math.hypot(dx, dz) < 1e-4) return;
      this.wallFace(a, b, y0, y1, [dz, 0, -dx], style);
    });
    if (!skip.includes("t"))
      this.polygon(
        pts.map(([x, z]) => [x, y1, z]),
        [0, 1, 0],
        topStyle,
      );
    if (!skip.includes("b"))
      this.polygon(
        pts.map(([x, z]) => [x, y0, z]),
        [0, -1, 0],
        style,
      );
  }

  box(x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, style: SurfaceStyle, skip = "b"): void {
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (z1 < z0) [z0, z1] = [z1, z0];
    if (!skip.includes("f")) this.wallFace([x0, z1], [x1, z1], y0, y1, [0, 0, 1], style);
    if (!skip.includes("k")) this.wallFace([x0, z0], [x1, z0], y0, y1, [0, 0, -1], style);
    if (!skip.includes("l")) this.wallFace([x0, z0], [x0, z1], y0, y1, [-1, 0, 0], style);
    if (!skip.includes("r")) this.wallFace([x1, z0], [x1, z1], y0, y1, [1, 0, 0], style);
    const rect = (y: number): Vec3[] => [
      [x0, y, z0],
      [x1, y, z0],
      [x1, y, z1],
      [x0, y, z1],
    ];
    if (!skip.includes("t")) this.polygon(rect(y1), [0, 1, 0], style);
    if (!skip.includes("b")) this.polygon(rect(y0), [0, -1, 0], style);
  }

  rotatedBox(
    cx: number,
    cz: number,
    w: number,
    d: number,
    y0: number,
    y1: number,
    angle: number,
    style: SurfaceStyle,
    skip = "b",
  ): void {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    const corner = (x: number, z: number): Vec2 => [cx + x * c - z * s, cz + x * s + z * c];
    this.prism(
      [corner(-w / 2, -d / 2), corner(w / 2, -d / 2), corner(w / 2, d / 2), corner(-w / 2, d / 2)],
      y0,
      y1,
      style,
      skip,
    );
  }

  cylinder(
    cx: number,
    cz: number,
    r: number,
    y0: number,
    y1: number,
    segments: number,
    style: SurfaceStyle,
    skip = "b",
    rTop = r,
  ): void {
    this.patch(
      (s, t) => {
        const a = -s * Math.PI * 2;
        const rr = r + (rTop - r) * t;
        return [cx + Math.cos(a) * rr, y0 + (y1 - y0) * t, cz + Math.sin(a) * rr];
      },
      segments,
      1,
      Math.PI * 2 * Math.max(r, rTop),
      y1 - y0,
      style,
    );
    const ring = (y: number, rr: number): Vec3[] =>
      Array.from({ length: segments }, (_, i) => {
        const a = (i / segments) * Math.PI * 2;
        return [cx + Math.cos(a) * rr, y, cz + Math.sin(a) * rr];
      });
    if (!skip.includes("t")) this.polygon(ring(y1, rTop), [0, 1, 0], style);
    if (!skip.includes("b")) this.polygon(ring(y0, r), [0, -1, 0], style);
  }

  ellipsoid(
    cx: number,
    cy: number,
    cz: number,
    rx: number,
    ry: number,
    rz: number,
    segments: number,
    style: SurfaceStyle,
    wobble = 0,
  ): void {
    this.patch(
      (s, t) => {
        const a = -s * Math.PI * 2;
        const b = (t - 0.5) * Math.PI;
        const k = 1 + wobble * Math.sin(a * 5 + b * 3) * Math.cos(b * 7 - a * 2);
        return [
          cx + Math.cos(a) * Math.cos(b) * rx * k,
          cy + Math.sin(b) * ry * k,
          cz + Math.sin(a) * Math.cos(b) * rz * k,
        ];
      },
      segments,
      Math.max(4, Math.round(segments / 2)),
      Math.PI * 2 * Math.max(rx, rz),
      Math.PI * ry,
      style,
    );
  }

  lamp(x: number, y: number, z: number, unit: number, power = 2.4, radius = 0.3): void {
    this.lamps.push({ x, y, z, unit, power, radius });
  }
}

function isConvex(p: Vec2[]): boolean {
  return p.every((a, i) => {
    const b = p[(i + 1) % p.length]!;
    const c = p[(i + 2) % p.length]!;
    return (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) >= -1e-9;
  });
}
