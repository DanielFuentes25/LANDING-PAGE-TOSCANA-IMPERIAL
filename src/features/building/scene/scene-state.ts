import type { Shot } from "../lib/choreography.ts";
import type { Zone } from "../lib/floors.ts";

export const INTRO_START = 0.25;

export interface SceneState {
  progress: number;
  shots: readonly Shot[];
  zone: Zone | null;
  hover: Zone | null;
  intro: number;
  drag: number;
  still: boolean;
  visible: boolean;
  frame: readonly [number, number, number, number];
  labels: HTMLElement | null;
  pick: (x: number, y: number) => Zone | null;
  requestFrame: () => void;
}

export const createSceneState = (shots: readonly Shot[]): SceneState => ({
  progress: 0,
  shots,
  zone: null,
  hover: null,
  intro: INTRO_START,
  drag: 0,
  still: false,
  visible: true,
  frame: [0, 0, 1, 1],
  labels: null,
  pick: () => null,
  requestFrame: () => {},
});
