import { clamp, mix, travel } from "@/features/building/lib/choreography.ts";
import type { Layout } from "./itinerary.ts";

export function progressAt(offsets: readonly number[], scroll: number): number {
  const last = offsets.length - 1;
  if (last < 1 || scroll <= offsets[0]!) return 0;
  if (scroll >= offsets[last]!) return last;
  let i = 0;
  while (i < last - 1 && scroll >= offsets[i + 1]!) i++;
  return i + clamp((scroll - offsets[i]!) / Math.max(1, offsets[i + 1]! - offsets[i]!), 0, 1);
}

export type Frame = readonly [number, number, number, number];

export interface Obstacles {
  copy: { top: number; right: number };
  panel: { left: number; bottom: number; row: boolean };
}

const TYPICAL: Record<"wide" | "tall", Record<Layout, Frame>> = {
  wide: {
    hero: [0.49, 0.09, 0.98, 0.985],
    brief: [0.362, 0.15, 0.918, 0.93],
    card: [0.362, 0.13, 0.918, 0.95],
    closing: [0.384, 0.1, 0.96, 0.97],
  },
  tall: {
    hero: [0.03, 0.095, 0.97, 0.585],
    brief: [0.02, 0.165, 0.98, 0.705],
    card: [0.02, 0.165, 0.98, 0.625],
    closing: [0.03, 0.1, 0.97, 0.555],
  },
};
const MIN_HEIGHT = 0.34;

export function freeArea(layout: Layout, tall: boolean, obstacles?: Obstacles): Frame {
  let [left, top, right, bottom] = TYPICAL[tall ? "tall" : "wide"][layout];
  if (!obstacles) return [left, top, right, bottom];
  const { copy, panel } = obstacles;
  const onFloor = layout === "brief" || layout === "card";
  if (onFloor && panel.row) top = panel.bottom + 0.005;
  if (onFloor && !panel.row) right = panel.left - 0.008;
  if (!tall) left = copy.right + 0.012;
  else bottom = onFloor ? Math.max(copy.top + 0.025, top + MIN_HEIGHT) : copy.top - 0.01;
  return [left, top, right, bottom];
}

export function frameAt(frames: readonly Frame[], progress: number): Frame {
  const p = clamp(progress, 0, frames.length - 1);
  const i = Math.min(frames.length - 2, Math.floor(p));
  const a = frames[i]!;
  const b = frames[i + 1]!;
  const t = travel(p - i);
  return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t), mix(a[3], b[3], t)];
}
