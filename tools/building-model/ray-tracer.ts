const BINS = 12;
const LEAF = 4;

export interface BvhData {
  nodes: SharedArrayBuffer;
  triangles: SharedArrayBuffer;
  order: SharedArrayBuffer;
}

export function buildBvh(positions: Float32Array, index: Uint32Array): BvhData {
  const count = index.length / 3;
  const box = new Float32Array(count * 6);
  const center = new Float32Array(count * 3);
  for (let t = 0; t < count; t++) {
    for (let k = 0; k < 3; k++) {
      const a = positions[index[t * 3]! * 3 + k]!;
      const b = positions[index[t * 3 + 1]! * 3 + k]!;
      const c = positions[index[t * 3 + 2]! * 3 + k]!;
      const lo = Math.min(a, b, c);
      const hi = Math.max(a, b, c);
      box[t * 6 + k] = lo - 1e-4;
      box[t * 6 + 3 + k] = hi + 1e-4;
      center[t * 3 + k] = (lo + hi) / 2;
    }
  }
  const order = new Uint32Array(new SharedArrayBuffer(count * 4));
  for (let i = 0; i < count; i++) order[i] = i;
  const nodes: number[] = [];
  const newNode = (): number => nodes.push(0, 0, 0, 0, 0, 0, 0, 0) / 8 - 1;

  const area = (b: Float64Array, o: number): number => {
    const x = b[o + 3]! - b[o]!;
    const y = b[o + 4]! - b[o + 1]!;
    const z = b[o + 5]! - b[o + 2]!;
    return x < 0 ? 0 : x * y + y * z + z * x;
  };
  const reset = (b: Float64Array, o: number): void => {
    b[o] = b[o + 1] = b[o + 2] = Infinity;
    b[o + 3] = b[o + 4] = b[o + 5] = -Infinity;
  };
  const grow = (b: Float64Array, o: number, src: ArrayLike<number>, s: number): void => {
    for (let k = 0; k < 3; k++) {
      if (src[s + k]! < b[o + k]!) b[o + k] = src[s + k]!;
      if (src[s + 3 + k]! > b[o + 3 + k]!) b[o + 3 + k] = src[s + 3 + k]!;
    }
  };

  const bins = new Float64Array(BINS * 6);
  const binCount = new Int32Array(BINS);
  const right = new Float64Array(BINS * 6);
  const rightCount = new Int32Array(BINS);
  const acc = new Float64Array(6);
  const root = newNode();
  const stack: [number, number, number][] = [[root, 0, count]];
  while (stack.length) {
    const [node, from, to] = stack.pop()!;
    const bounds = new Float64Array(6);
    const cb = new Float64Array(6);
    reset(bounds, 0);
    reset(cb, 0);
    for (let i = from; i < to; i++) {
      const t = order[i]!;
      grow(bounds, 0, box, t * 6);
      for (let k = 0; k < 3; k++) {
        const c = center[t * 3 + k]!;
        if (c < cb[k]!) cb[k] = c;
        if (c > cb[3 + k]!) cb[3 + k] = c;
      }
    }
    for (let k = 0; k < 3; k++) {
      nodes[node * 8 + k] = bounds[k]!;
      nodes[node * 8 + 4 + k] = bounds[3 + k]!;
    }
    let bestCost = Infinity;
    let bestAxis = -1;
    let bestSplit = 0;
    if (to - from > LEAF) {
      for (let axis = 0; axis < 3; axis++) {
        const size = cb[3 + axis]! - cb[axis]!;
        if (size < 1e-5) continue;
        const scale = BINS / size;
        for (let b = 0; b < BINS; b++) reset(bins, b * 6);
        binCount.fill(0);
        for (let i = from; i < to; i++) {
          const t = order[i]!;
          const b = Math.min(BINS - 1, Math.floor((center[t * 3 + axis]! - cb[axis]!) * scale));
          binCount[b]!++;
          grow(bins, b * 6, box, t * 6);
        }
        reset(acc, 0);
        let n = 0;
        for (let b = BINS - 1; b > 0; b--) {
          grow(acc, 0, bins, b * 6);
          n += binCount[b]!;
          right.set(acc, b * 6);
          rightCount[b] = n;
        }
        reset(acc, 0);
        n = 0;
        for (let b = 0; b < BINS - 1; b++) {
          grow(acc, 0, bins, b * 6);
          n += binCount[b]!;
          if (!n || !rightCount[b + 1]) continue;
          const cost = area(acc, 0) * n + area(right, (b + 1) * 6) * rightCount[b + 1]!;
          if (cost < bestCost) {
            bestCost = cost;
            bestAxis = axis;
            bestSplit = b;
          }
        }
      }
    }
    if (bestAxis < 0 || (to - from <= 8 && bestCost >= area(bounds, 0) * (to - from))) {
      nodes[node * 8 + 3] = from;
      nodes[node * 8 + 7] = to - from;
      continue;
    }
    const scale = BINS / (cb[3 + bestAxis]! - cb[bestAxis]!);
    let i = from;
    let j = to - 1;
    while (i <= j) {
      const t = order[i]!;
      if (Math.min(BINS - 1, Math.floor((center[t * 3 + bestAxis]! - cb[bestAxis]!) * scale)) <= bestSplit) i++;
      else {
        order[i] = order[j]!;
        order[j--] = t;
      }
    }
    const left = newNode();
    newNode();
    nodes[node * 8 + 3] = left;
    nodes[node * 8 + 7] = 0;
    stack.push([left, from, i], [left + 1, i, to]);
  }

  const nodeData = new SharedArrayBuffer(nodes.length * 4);
  new Float32Array(nodeData).set(nodes);
  const triangles = new SharedArrayBuffer(count * 36);
  const tri = new Float32Array(triangles);
  for (let i = 0; i < count; i++) {
    const t = order[i]!;
    for (let k = 0; k < 3; k++) {
      const a = positions[index[t * 3]! * 3 + k]!;
      tri[i * 9 + k] = a;
      tri[i * 9 + 3 + k] = positions[index[t * 3 + 1]! * 3 + k]! - a;
      tri[i * 9 + 6 + k] = positions[index[t * 3 + 2]! * 3 + k]! - a;
    }
  }
  return { nodes: nodeData, triangles, order: order.buffer };
}

export class RayTracer {
  t = 0;
  u = 0;
  v = 0;
  private readonly nodes: Float32Array;
  private readonly tri: Float32Array;
  private readonly stack = new Int32Array(64);

  constructor(data: BvhData) {
    this.nodes = new Float32Array(data.nodes);
    this.tri = new Float32Array(data.triangles);
  }

  cast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, limit: number, any: boolean): number {
    const { nodes, tri, stack } = this;
    const ix = 1 / (dx || 1e-9);
    const iy = 1 / (dy || 1e-9);
    const iz = 1 / (dz || 1e-9);
    let best = limit;
    let found = -1;
    let bu = 0;
    let bv = 0;
    let sp = 0;
    let node = 0;
    for (;;) {
      const n = node * 8;
      const count = nodes[n + 7]!;
      if (count > 0) {
        const first = nodes[n + 3]!;
        for (let i = first; i < first + count; i++) {
          const k = i * 9;
          const e1x = tri[k + 3]!;
          const e1y = tri[k + 4]!;
          const e1z = tri[k + 5]!;
          const e2x = tri[k + 6]!;
          const e2y = tri[k + 7]!;
          const e2z = tri[k + 8]!;
          const px = dy * e2z - dz * e2y;
          const py = dz * e2x - dx * e2z;
          const pz = dx * e2y - dy * e2x;
          const det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-10 && det < 1e-10) continue;
          const inv = 1 / det;
          const sx = ox - tri[k]!;
          const sy = oy - tri[k + 1]!;
          const sz = oz - tri[k + 2]!;
          const u = (sx * px + sy * py + sz * pz) * inv;
          if (u < -1e-6 || u > 1.000001) continue;
          const qx = sy * e1z - sz * e1y;
          const qy = sz * e1x - sx * e1z;
          const qz = sx * e1y - sy * e1x;
          const v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < -1e-6 || u + v > 1.000001) continue;
          const t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t <= 1e-5 || t >= best) continue;
          if (any) return i;
          best = t;
          found = i;
          bu = u;
          bv = v;
        }
        if (sp === 0) break;
        node = stack[--sp]!;
        continue;
      }
      const left = nodes[n + 3]!;
      const a = left * 8;
      const b = a + 8;
      let t0 = (nodes[a]! - ox) * ix;
      let t1 = (nodes[a + 4]! - ox) * ix;
      let near = t0 < t1 ? t0 : t1;
      let far = t0 < t1 ? t1 : t0;
      t0 = (nodes[a + 1]! - oy) * iy;
      t1 = (nodes[a + 5]! - oy) * iy;
      near = Math.max(near, t0 < t1 ? t0 : t1);
      far = Math.min(far, t0 < t1 ? t1 : t0);
      t0 = (nodes[a + 2]! - oz) * iz;
      t1 = (nodes[a + 6]! - oz) * iz;
      near = Math.max(near, t0 < t1 ? t0 : t1);
      far = Math.min(far, t0 < t1 ? t1 : t0);
      const hitA = far >= near && far > 0 && near < best;
      const nearA = near;
      t0 = (nodes[b]! - ox) * ix;
      t1 = (nodes[b + 4]! - ox) * ix;
      near = t0 < t1 ? t0 : t1;
      far = t0 < t1 ? t1 : t0;
      t0 = (nodes[b + 1]! - oy) * iy;
      t1 = (nodes[b + 5]! - oy) * iy;
      near = Math.max(near, t0 < t1 ? t0 : t1);
      far = Math.min(far, t0 < t1 ? t1 : t0);
      t0 = (nodes[b + 2]! - oz) * iz;
      t1 = (nodes[b + 6]! - oz) * iz;
      near = Math.max(near, t0 < t1 ? t0 : t1);
      far = Math.min(far, t0 < t1 ? t1 : t0);
      const hitB = far >= near && far > 0 && near < best;
      if (hitA && hitB) {
        const aFirst = nearA <= near;
        stack[sp++] = aFirst ? left + 1 : left;
        node = aFirst ? left : left + 1;
      } else if (hitA) node = left;
      else if (hitB) node = left + 1;
      else {
        if (sp === 0) break;
        node = stack[--sp]!;
      }
    }
    this.t = best;
    this.u = bu;
    this.v = bv;
    return found;
  }
}
