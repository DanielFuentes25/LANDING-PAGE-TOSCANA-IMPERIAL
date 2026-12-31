export const LOBBY_HEIGHT = 3.6;
export const STOREY_HEIGHT = 2.95;
export const WALL_HEIGHT = 2.65;
export const ROOF_LEVEL = 9;
export const TOP_FLOOR = 8;

export const levelY = (level: number): number => (level <= 1 ? 0 : LOBBY_HEIGHT + (level - 2) * STOREY_HEIGHT);

export type FloorKind = "lobby" | "family" | "studios" | "terrace" | "roof";

export function floorKind(level: number): FloorKind {
  if (level <= 1) return "lobby";
  if (level <= 5) return "family";
  if (level <= 7) return "studios";
  return level === TOP_FLOOR ? "terrace" : "roof";
}

export const ZONE = {
  common: 0,
  family99: 1,
  family115: 2,
  studio1: 3,
  studio2: 4,
  studio3: 5,
  terrace: 6,
  social: 7,
} as const;
export type Zone = (typeof ZONE)[keyof typeof ZONE];
export const ZONE_COUNT = 8;
