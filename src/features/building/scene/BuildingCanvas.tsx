import { useEffect, useRef } from "react";
import type { Stop } from "../lib/choreography.ts";
import { loadBuilding } from "./assets.ts";
import { mountScene } from "./scene.ts";
import type { SceneState } from "./scene-state.ts";

export interface BuildingCanvasProps {
  stops: readonly Stop[];
  state: SceneState;
  className?: string | undefined;
  onReady: () => void;
  onError: () => void;
}

export default function BuildingCanvas({ stops, state, className, onReady, onError }: BuildingCanvasProps) {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let unmount: (() => void) | undefined;
    let active = true;
    loadBuilding()
      .then((assets) => {
        if (active && canvas.current) unmount = mountScene(canvas.current, { assets, stops, state, onReady });
      })
      .catch((error: unknown) => {
        console.error(error);
        if (active) onError();
      });
    return () => {
      active = false;
      unmount?.();
    };
  }, [stops, state, onReady, onError]);

  return <canvas ref={canvas} className={className} aria-hidden="true" />;
}
