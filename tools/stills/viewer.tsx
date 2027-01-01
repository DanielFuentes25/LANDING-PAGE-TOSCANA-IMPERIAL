import { createRoot } from "react-dom/client";
import BuildingCanvas from "@/features/building/scene/BuildingCanvas.tsx";
import { createSceneState } from "@/features/building/scene/scene-state.ts";
import { stops } from "@/features/tour/itinerary.ts";
import { frameAt, freeArea } from "@/features/tour/scroll-map.ts";

const query = new URLSearchParams(window.location.search);
const progress = Number(query.get("parada") ?? 0);
const tall = query.has("alto");

const state = createSceneState(stops.map((stop) => (tall ? stop.tallShot : stop.shot)));
state.still = true;
state.progress = progress;
state.intro = Number(query.get("luces") ?? 1);
state.frame = query.has("centrado")
  ? [0.12, 0.12, 0.88, 0.9]
  : frameAt(
      stops.map((stop) => freeArea(stop.layout, tall)),
      progress,
    );

const onReady = (): void => void setTimeout(() => document.body.setAttribute("data-listo", ""), 400);
const onError = (): void => document.body.setAttribute("data-error", "");
createRoot(document.getElementById("root")!).render(
  <BuildingCanvas stops={stops} state={state} onReady={onReady} onError={onError} />,
);
