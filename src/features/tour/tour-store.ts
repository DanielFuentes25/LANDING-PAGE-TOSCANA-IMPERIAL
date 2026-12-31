import { create } from "zustand";
import type { UnitId } from "@/content/types.ts";
import { createSceneState } from "@/features/building/scene/scene-state.ts";
import { stops } from "./itinerary.ts";

interface TourStore {
  stop: number;
  direction: 1 | -1;
  chosen: UnitId | null;
  active: boolean;
  setStop: (stop: number) => void;
  choose: (unit: UnitId) => void;
  setActive: (active: boolean) => void;
}

export const useTour = create<TourStore>()((set) => ({
  stop: 0,
  direction: 1,
  chosen: null,
  active: true,
  setStop: (stop) => set((s) => (s.stop === stop ? s : { stop, chosen: null, direction: stop > s.stop ? 1 : -1 })),
  choose: (chosen) => set({ chosen }),
  setActive: (active) => set({ active }),
}));

export const selectUnit = (s: Pick<TourStore, "stop" | "chosen">): UnitId | null =>
  s.chosen ?? stops[s.stop]?.unit ?? null;
export const selectLevel = (s: Pick<TourStore, "stop">): number => stops[s.stop]?.level ?? 1;

export const sceneState = createSceneState(stops.map((stop) => stop.shot));
