import { CLEAR, mx, mz } from "./scale.ts";
import {
  type LayerId,
  type ModuleMesh,
  type Rgb,
  type SurfaceStyle,
  type Vec2,
  type Vec3,
  Layer,
  hex,
} from "./mesh.ts";

export type Rect = readonly [number, number, number, number];
export interface WindowRect {
  rect: Rect;
  sill: number;
  head: number;
}
export interface UnitArea {
  unit: number;
  outline: readonly Vec2[];
}
export interface FloorPlan {
  walls: readonly Rect[];
  windows: readonly WindowRect[];
  doors: readonly Rect[];
  units: readonly UnitArea[];
}

const W = 1000;
const HGT = 600;
const OUTSIDE = 255;
const DOOR_HEAD = 2.1;
const PLASTER: Rgb = hex("#efe8dc");
const FRAME: Rgb = hex("#23262b");
export const CAP: Rgb = hex("#0a2239");

type Spans = readonly (readonly [number, number])[];

const inPolygon = (poly: readonly Vec2[], x: number, y: number): boolean => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i]!;
    const [xj, yj] = poly[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

function exposed(a: Spans, b: Spans): [number, number][] {
  let parts: [number, number][] = a.map(([p, q]) => [p, q]);
  for (const [p, q] of b) {
    parts = parts.flatMap(([s, e]): [number, number][] => {
      if (q <= s || p >= e) return [[s, e]];
      const out: [number, number][] = [];
      if (p > s) out.push([s, p]);
      if (q < e) out.push([q, e]);
      return out;
    });
  }
  return parts.filter(([s, e]) => e - s > 0.01);
}

export function buildWalls(mesh: ModuleMesh, plan: FloorPlan): { unitAt: (px: number, py: number) => number } {
  const spans: Spans[] = [[], [[0, CLEAR]]];
  const cells = new Uint8Array(W * HGT);
  const units = new Uint8Array(W * HGT).fill(OUTSIDE);

  const fill = ([x0, y0, x1, y1]: Rect, id: number, onlyEmpty: boolean): void => {
    for (let y = y0; y < y1; y++) {
      for (let x = x0; x < x1; x++) {
        const i = y * W + x;
        if (!onlyEmpty || cells[i] === 0) cells[i] = id;
      }
    }
  };
  for (const r of plan.walls) fill(r, 1, false);
  for (const w of plan.windows) {
    const id = spans.length;
    const s: [number, number][] = [];
    if (w.sill > 0) s.push([0, w.sill]);
    if (w.head < CLEAR) s.push([w.head, CLEAR]);
    spans.push(s);
    fill(w.rect, id, false);
  }
  const doorId = spans.length;
  spans.push([[DOOR_HEAD, CLEAR]]);
  for (const r of plan.doors) fill(r, doorId, true);

  for (const { unit, outline } of plan.units) {
    for (let y = 0; y < HGT; y++)
      for (let x = 0; x < W; x++) if (inPolygon(outline, x + 0.5, y + 0.5)) units[y * W + x] = unit;
  }
  const unitAt = (px: number, py: number): number => {
    const x = Math.round(px);
    const y = Math.round(py);
    return x < 0 || y < 0 || x >= W || y >= HGT ? OUTSIDE : units[y * W + x]!;
  };

  const faceUnit = (ax: number, ay: number, sx: number, sy: number, ox: number, oy: number): number => {
    for (let k = 2; k < 7; k += 2) {
      const u = unitAt(ax + ox * k, ay + oy * k);
      if (u !== OUTSIDE) return u;
    }
    for (let k = 2; k < 9; k += 2) {
      const u = unitAt(sx - ox * k, sy - oy * k);
      if (u !== OUTSIDE) return u;
    }
    return 0;
  };

  const emit = (a: Vec2, b: Vec2, solid: number, air: number, n: Vec3, unit: number): void => {
    const style: SurfaceStyle = { tint: PLASTER, unit, density: 9 };
    for (const [y0, y1] of exposed(spans[solid]!, spans[air]!)) mesh.wallFace(a, b, y0, y1, n, style);
  };

  for (let y = 1; y < HGT; y++) {
    let start = -1;
    let key = "";
    for (let x = 0; x <= W; x++) {
      const up = x < W ? cells[(y - 1) * W + x]! : 0;
      const dn = x < W ? cells[y * W + x]! : 0;
      const k =
        up === dn || x === W ? "" : `${up},${dn},${faceUnit(x, y, x, y - 1, 0, 1)},${faceUnit(x, y - 1, x, y, 0, -1)}`;
      if (k === key) continue;
      if (key) {
        const [u, d, uDown, uUp] = key.split(",").map(Number) as [number, number, number, number];
        const a: Vec2 = [mx(start), mz(y)];
        const b: Vec2 = [mx(x), mz(y)];
        emit(a, b, u, d, [0, 0, 1], uDown);
        emit(a, b, d, u, [0, 0, -1], uUp);
      }
      key = k;
      start = x;
    }
  }
  for (let x = 1; x < W; x++) {
    let start = -1;
    let key = "";
    for (let y = 0; y <= HGT; y++) {
      const lf = y < HGT ? cells[y * W + x - 1]! : 0;
      const rt = y < HGT ? cells[y * W + x]! : 0;
      const k =
        lf === rt || y === HGT
          ? ""
          : `${lf},${rt},${faceUnit(x, y, x - 1, y, 1, 0)},${faceUnit(x - 1, y, x, y, -1, 0)}`;
      if (k === key) continue;
      if (key) {
        const [l, r, uRight, uLeft] = key.split(",").map(Number) as [number, number, number, number];
        const a: Vec2 = [mx(x), mz(start)];
        const b: Vec2 = [mx(x), mz(y)];
        emit(a, b, l, r, [1, 0, 0], uRight);
        emit(a, b, r, l, [-1, 0, 0], uLeft);
      }
      key = k;
      start = y;
    }
  }

  for (const w of plan.windows) addWindow(mesh, w, unitAt);

  const used = new Uint8Array(W * HGT);
  for (let y = 0; y < HGT; y++) {
    for (let x = 0; x < W; x++) {
      if (cells[y * W + x] !== 1 || used[y * W + x]) continue;
      let x1 = x;
      while (x1 < W && cells[y * W + x1] === 1 && !used[y * W + x1]) x1++;
      let y1 = y + 1;
      const rowOk = (yy: number): boolean => {
        for (let i = x; i < x1; i++) if (cells[yy * W + i] !== 1 || used[yy * W + i]) return false;
        return true;
      };
      while (y1 < HGT && rowOk(y1)) y1++;
      for (let yy = y; yy < y1; yy++) used.fill(1, yy * W + x, yy * W + x1);
      addCap(mesh, [
        [mx(x), mz(y)],
        [mx(x1), mz(y)],
        [mx(x1), mz(y1)],
        [mx(x), mz(y1)],
      ]);
    }
  }
  return { unitAt };
}

export function addCap(mesh: ModuleMesh, outline: Vec2[]): void {
  mesh.polygon(
    outline.map(([x, z]): Vec3 => [x, 0, z]),
    [0, 1, 0],
    { tint: CAP, unit: 0, density: 1 },
    mesh.caps,
  );
}

function addWindow(
  mesh: ModuleMesh,
  { rect: [x0, y0, x1, y1], sill, head }: WindowRect,
  unitAt: (x: number, y: number) => number,
): void {
  const alongX = x1 - x0 >= y1 - y0;
  const cx = (x0 + x1) / 2;
  const cy = (y0 + y1) / 2;
  const near = alongX ? [unitAt(cx, y0 - 3), unitAt(cx, y1 + 3)] : [unitAt(x0 - 3, cy), unitAt(x1 + 3, cy)];
  const unit = near.find((u) => u !== OUTSIDE && u !== 0) ?? 0;
  const plaster: SurfaceStyle = { tint: PLASTER, unit, density: 6 };
  const frame: SurfaceStyle = { tint: FRAME, unit, density: 4 };
  const X0 = mx(x0);
  const X1 = mx(x1);
  const Z0 = mz(y0);
  const Z1 = mz(y1);
  if (sill > 0) {
    mesh.polygon(
      [
        [X0, sill, Z0],
        [X1, sill, Z0],
        [X1, sill, Z1],
        [X0, sill, Z1],
      ],
      [0, 1, 0],
      plaster,
    );
  }
  if (head < CLEAR) {
    mesh.polygon(
      [
        [X0, head, Z0],
        [X1, head, Z0],
        [X1, head, Z1],
        [X0, head, Z1],
      ],
      [0, -1, 0],
      plaster,
    );
  }
  const t = 0.05;
  const d = 0.07;
  const length = alongX ? X1 - X0 : Z1 - Z0;
  const at = (p: number, q: number, yA: number, yB: number, skip: string): void => {
    if (alongX) mesh.box(X0 + p, X0 + q, yA, yB, mz(cy) - d / 2, mz(cy) + d / 2, frame, skip);
    else mesh.box(mx(cx) - d / 2, mx(cx) + d / 2, yA, yB, Z0 + p, Z0 + q, frame, skip);
  };
  const sides = alongX ? "lr" : "fk";
  at(0, length, sill, sill + t, `b${sides}`);
  at(0, length, head - t, head, `t${sides}`);
  at(0, t, sill + t, head - t, "tb");
  at(length - t, length, sill + t, head - t, "tb");
  const leaves = Math.max(1, Math.round(length / 1.15));
  for (let i = 1; i < leaves; i++)
    at((length * i) / leaves - t / 2, (length * i) / leaves + t / 2, sill + t, head - t, "tb");
  const glass: SurfaceStyle = { tint: [0.6, 0.75, 0.85], unit };
  if (alongX) mesh.wallFace([X0, mz(cy)], [X1, mz(cy)], sill, head, [0, 0, 1], glass, mesh.glass);
  else mesh.wallFace([mx(cx), Z0], [mx(cx), Z1], sill, head, [1, 0, 0], glass, mesh.glass);
}

export interface RailingOptions {
  y?: number;
  height?: number;
  unit: number;
  fascia?: { tint: Rgb; y0: number; y1: number; depth?: number; layer?: LayerId };
}

export function addRailing(
  mesh: ModuleMesh,
  line: readonly Vec2[],
  { y = 0, height = 1.02, unit, fascia }: RailingOptions,
): void {
  const metal: SurfaceStyle = { tint: hex("#c9ccd0"), unit, density: 4 };
  const glass: SurfaceStyle = { tint: [0.78, 0.88, 0.92], unit };
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, ay] = line[i]!;
    const [bx, by] = line[i + 1]!;
    const a: Vec2 = [mx(ax), mz(ay)];
    const b: Vec2 = [mx(bx), mz(by)];
    const alongX = Math.abs(a[0] - b[0]) >= Math.abs(a[1] - b[1]);
    const lo = alongX ? Math.min(a[0], b[0]) : Math.min(a[1], b[1]);
    const hi = alongX ? Math.max(a[0], b[0]) : Math.max(a[1], b[1]);
    const c = alongX ? a[1] : a[0];
    const bar = (p: number, q: number, yA: number, yB: number, w: number, style: SurfaceStyle, skip: string): void => {
      if (alongX) mesh.box(p, q, yA, yB, c - w / 2, c + w / 2, style, skip);
      else mesh.box(c - w / 2, c + w / 2, yA, yB, p, q, style, skip);
    };
    bar(lo - 0.02, hi + 0.02, y + height, y + height + 0.045, 0.06, metal, "");
    const posts = Math.max(1, Math.round((hi - lo) / 1.25));
    for (let k = 0; k <= posts; k++) {
      const p = lo + ((hi - lo) * k) / posts;
      bar(p - 0.018, p + 0.018, y, y + height, 0.036, metal, "tb");
    }
    const n: Vec3 = alongX ? [0, 0, 1] : [1, 0, 0];
    mesh.wallFace(a, b, y + 0.06, y + height - 0.02, n, glass, mesh.glass);
    if (fascia) {
      const w = fascia.depth ?? 0.12;
      bar(
        lo - w / 2,
        hi + w / 2,
        fascia.y0,
        fascia.y1,
        w,
        { tint: fascia.tint, unit, density: 8, layer: fascia.layer ?? Layer.flat },
        "",
      );
    }
  }
}
