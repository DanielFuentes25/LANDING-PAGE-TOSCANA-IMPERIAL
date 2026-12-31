export const METERS_PER_PX = 0.024;

const CENTER_X = 489;
const CENTER_Z = 284;

export const mx = (px: number): number => (px - CENTER_X) * METERS_PER_PX;
export const mz = (py: number): number => (py - CENTER_Z) * METERS_PER_PX;

export const STOREY = 2.95;
export const CLEAR = 2.65;
export const SLAB = STOREY - CLEAR;
export const LOBBY = 3.6;

export const levelY = (n: number): number => (n <= 1 ? 0 : LOBBY + (n - 2) * STOREY);

export const streetY = (x: number): number => -1.62 + 0.078 * Math.max(-15, Math.min(15, x));
