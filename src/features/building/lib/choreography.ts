import { ROOF_LEVEL, WALL_HEIGHT, type Zone, ZONE } from "./floors.ts";

export const clamp = (v: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, v));
export const mix = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (t: number): number => {
  const x = clamp(t, 0, 1);
  return x * x * (3 - 2 * x);
};

export interface Shot {
  target: readonly [number, number, number];
  azimuth: number;
  pitch: number;
  fit: readonly [number, number];
}

export interface Stop {
  level: number;
  zone: Zone | null;
  shot: Shot;
}

const REST = 0.3;

export function travel(fraction: number): number {
  return smooth((fraction - REST / 2) / (1 - REST));
}

export function openLevel(stops: readonly Stop[], progress: number): number {
  const p = clamp(progress, 0, stops.length - 1);
  const i = Math.min(stops.length - 2, Math.floor(p));
  return mix(stops[i]!.level, stops[i + 1]!.level, travel(p - i));
}

export interface FloorPose {
  lift: number;
  fade: number;
  cut: number;
}

const LIFT = 9;
export const CUT_HEIGHT = 1.3;

export function floorPose(level: number, open: number): FloorPose {
  const away = clamp(level - open, 0, 1);
  const pose: FloorPose = { lift: LIFT * away * away, fade: 1 - smooth((away - 0.12) / 0.7), cut: 99 };
  if (level >= ROOF_LEVEL) return pose;
  const opened = 1 - smooth(Math.abs(open - level) / 0.42);
  if (opened > 0) pose.cut = mix(level === 1 ? 3.9 : WALL_HEIGHT + 0.02, CUT_HEIGHT, opened);
  return pose;
}

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  azimuth: number;
  pitch: number;
  width: number;
  height: number;
}

export function cameraPose(shots: readonly Shot[], progress: number): CameraPose {
  const p = clamp(progress, 0, shots.length - 1);
  const i = Math.min(shots.length - 2, Math.floor(p));
  const a = shots[i]!;
  const b = shots[i + 1]!;
  const t = travel(p - i);
  return {
    x: mix(a.target[0], b.target[0], t),
    y: mix(a.target[1], b.target[1], t),
    z: mix(a.target[2], b.target[2], t),
    azimuth: mix(a.azimuth, b.azimuth, t),
    pitch: mix(a.pitch, b.pitch, t),
    width: mix(a.fit[0], b.fit[0], t),
    height: mix(a.fit[1], b.fit[1], t),
  };
}

export const sunset = (progress: number, stopCount: number): number =>
  mix(0.3, 0.07, smooth(progress / Math.max(1, stopCount - 1)));

export function nightLight(level: number, zone: Zone): number {
  if (level === 1 || zone === ZONE.common) return 0.9;
  if (zone === ZONE.terrace) return 1;
  const pattern = [0.95, 0.12, 0.7, 1, 0.3, 0.85, 0.08, 1, 0.6, 0.9, 0.2];
  return pattern[(level * 5 + zone * 3) % pattern.length]!;
}
