import { type RefObject, useCallback, useEffect, useRef } from "react";
import { REDUCED_MOTION, TALL_SCREEN, useMediaQuery } from "@/shared/hooks/use-media-query.ts";
import { stops } from "./itinerary.ts";
import { type Frame, frameAt, freeArea, progressAt } from "./scroll-map.ts";
import { sceneState, useTour } from "./tour-store.ts";

const wideShots = stops.map((stop) => stop.shot);
const tallShots = stops.map((stop) => stop.tallShot);

function measureFrames(tour: HTMLElement, steps: readonly HTMLElement[], tall: boolean): Frame[] {
  const stage = tour.querySelector<HTMLElement>("[data-stage]");
  const panel = tour.querySelector<HTMLElement>("[data-panel]");
  return steps.map((step, i) => {
    const { layout } = stops[i]!;
    const copy = step.closest("article, section")?.querySelector("[data-copy]");
    if (!stage || !panel || !copy?.parentElement) return freeArea(layout, tall);
    const box = copy.getBoundingClientRect();
    const screen = copy.parentElement.getBoundingClientRect();
    const { clientWidth: width, clientHeight: height } = stage;
    return freeArea(layout, tall, {
      copy: { top: (box.top - screen.top) / height, right: (box.right - screen.left) / width },
      panel: {
        left: panel.offsetLeft / width,
        bottom: (panel.offsetTop + panel.offsetHeight) / height,
        row: panel.offsetWidth > panel.offsetHeight,
      },
    });
  });
}

export function useTourScroll(root: RefObject<HTMLElement | null>): (stop: number) => void {
  const reduced = useMediaQuery(REDUCED_MOTION);
  const tall = useMediaQuery(TALL_SCREEN);
  const offsets = useRef<number[]>([]);
  const frames = useRef<Frame[]>(stops.map(({ layout }) => freeArea(layout, false)));

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const { setStop, setActive } = useTour.getState();
    let queued = 0;

    const update = (): void => {
      queued = 0;
      const progress = progressAt(offsets.current, window.scrollY);
      const nearest = Math.round(progress);
      sceneState.shots = tall ? tallShots : wideShots;
      sceneState.still = reduced;
      if (reduced) sceneState.intro = 1;
      sceneState.progress = reduced ? nearest : progress;
      sceneState.frame = frameAt(frames.current, sceneState.progress);
      element.style.setProperty("--libre", sceneState.frame[3].toFixed(3));
      setStop(nearest);
      const { bottom } = element.getBoundingClientRect();
      const active = bottom > window.innerHeight * 0.35;
      setActive(active);
      if (bottom > 0) sceneState.requestFrame();
    };
    const queue = (): void => {
      queued ||= requestAnimationFrame(update);
    };
    const measure = (): void => {
      const steps = [...element.querySelectorAll<HTMLElement>("[data-stop]")];
      offsets.current = steps.map((step) => step.getBoundingClientRect().top + window.scrollY);
      frames.current = measureFrames(element, steps, tall);
      queue();
    };

    const observer = new ResizeObserver(measure);
    observer.observe(element);
    for (const copy of element.querySelectorAll("[data-copy]")) observer.observe(copy);
    measure();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(queued);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", measure);
    };
  }, [root, reduced, tall]);

  return useCallback(
    (stop: number) => {
      const top = offsets.current[stop];
      if (top !== undefined) window.scrollTo({ top: Math.ceil(top), behavior: reduced ? "instant" : "smooth" });
    },
    [reduced],
  );
}
