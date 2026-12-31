import { lazy, type PointerEvent, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { units } from "@/content/project.ts";
import type { Unit } from "@/content/types.ts";
import { clamp } from "@/features/building/lib/choreography.ts";
import { stops } from "./itinerary.ts";
import { Poster } from "./Poster.tsx";
import styles from "./Stage.module.css";
import { sceneState, selectUnit, useTour } from "./tour-store.ts";
import { canRender3d } from "./webgl.ts";

const loadCanvas = () => import("@/features/building/scene/BuildingCanvas.tsx");
const BuildingCanvas = lazy(loadCanvas);

const unitByZone = new Map<number, Unit>(Object.values(units).map((unit) => [unit.zone, unit]));

type Mode = "waiting" | "scene" | "stills";

export function Stage() {
  const [mode, setMode] = useState<Mode>("waiting");
  const [ready, setReady] = useState(false);
  const unit = useTour(selectUnit);
  const active = useTour((s) => s.active);
  const labels = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; from: number; moved: boolean } | null>(null);
  const onReady = useCallback(() => setReady(true), []);
  const showStills = useCallback(() => setMode("stills"), []);

  useEffect(() => {
    const start = (): void => {
      if (canRender3d()) loadCanvas().then(() => setMode("scene"), showStills);
      else showStills();
    };
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(start, { timeout: 1200 });
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(start, 300);
    return () => clearTimeout(id);
  }, [showStills]);

  useEffect(() => {
    sceneState.labels = labels.current;
    return () => {
      sceneState.labels = null;
    };
  }, []);

  useEffect(() => {
    sceneState.zone = unit ? units[unit].zone : null;
    sceneState.requestFrame();
  }, [unit]);

  useEffect(() => {
    sceneState.visible = active;
    sceneState.requestFrame();
  }, [active]);

  useEffect(
    () =>
      useTour.subscribe((now, before) => {
        if (now.stop !== before.stop) sceneState.drag = 0;
      }),
    [],
  );

  const zoneUnder = (event: PointerEvent<HTMLElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    return sceneState.pick((event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height);
  };
  const setHover = (event: PointerEvent<HTMLElement>, zone: number | null): void => {
    if (sceneState.hover === zone) return;
    sceneState.hover = zone as typeof sceneState.hover;
    event.currentTarget.dataset.pointing = zone !== null && unitByZone.has(zone) ? "true" : "false";
    sceneState.requestFrame();
  };

  return (
    <div
      className={styles.stage}
      data-stage
      onPointerDown={(event) => {
        if (event.button === 0) drag.current = { x: event.clientX, from: sceneState.drag, moved: false };
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        if (!start) {
          if (event.pointerType === "mouse") setHover(event, zoneUnder(event));
          return;
        }
        const distance = event.clientX - start.x;
        if (!start.moved && Math.abs(distance) < 6) return;
        if (!start.moved) event.currentTarget.setPointerCapture(event.pointerId);
        start.moved = true;
        sceneState.drag = clamp(start.from - distance * 0.22, -75, 75);
        sceneState.requestFrame();
      }}
      onPointerUp={(event) => {
        const start = drag.current;
        drag.current = null;
        if (!start || start.moved) return;
        const picked = unitByZone.get(zoneUnder(event) ?? -1);
        if (picked) useTour.getState().choose(picked.id);
      }}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onPointerLeave={(event) => setHover(event, null)}
    >
      {(mode !== "scene" || !ready) && <Poster stills={mode === "stills"} />}
      {mode === "scene" && (
        <Suspense>
          <div className={styles.canvas} data-ready={ready}>
            <BuildingCanvas
              stops={stops}
              state={sceneState}
              className={styles.surface}
              onReady={onReady}
              onError={showStills}
            />
          </div>
        </Suspense>
      )}
      <div className={styles.veil} />
      <div className={styles.labels} ref={labels} hidden={!ready} aria-hidden="true">
        {Object.values(units).map(({ id, zone, label }) => (
          <span key={id} className={styles.label} data-zone={zone} data-active={unit === id}>
            {label}
          </span>
        ))}
      </div>
    </div>
  );
}
