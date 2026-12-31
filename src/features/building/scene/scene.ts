import { LinearSRGBColorSpace, NoToneMapping, PerspectiveCamera, Scene, WebGLRenderer } from "three";
import type { Stop } from "../lib/choreography.ts";
import type { BuildingAssets } from "./assets.ts";
import { createBuilding } from "./building.ts";
import { createCameraRig, FOV } from "./camera-rig.ts";
import { createPointers } from "./pointers.ts";
import type { SceneState } from "./scene-state.ts";
import { createSurroundings } from "./surroundings.ts";

const INTRO_SECONDS = 2.6;
const IDLE_INTERVAL = 1000 / 31;
const MAX_PIXEL_RATIO = 1.75;
const MIN_PIXEL_RATIO = 0.75;

interface MountOptions {
  assets: BuildingAssets;
  stops: readonly Stop[];
  state: SceneState;
  onReady: () => void;
}

export function mountScene(canvas: HTMLCanvasElement, { assets, stops, state, onReady }: MountOptions): () => void {
  const renderer = new WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    stencil: false,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NoToneMapping;
  renderer.outputColorSpace = LinearSRGBColorSpace;
  let pixelRatio = Math.min(window.devicePixelRatio, MAX_PIXEL_RATIO);
  renderer.setPixelRatio(pixelRatio);

  const camera = new PerspectiveCamera(FOV);
  const scene = new Scene();
  const building = createBuilding(assets, stops, state);
  const surroundings = createSurroundings(stops, state);
  const moveCamera = createCameraRig(camera, state);
  const pointers = createPointers(camera, stops, state);
  scene.add(surroundings.root, building.root);

  const size = { width: 1, height: 1 };
  let compiled = false;
  let shown = false;
  let dirty = true;
  let frame = 0;
  let last = 0;
  const pace = { frames: 0, time: 0 };

  const draw = (now: number): void => {
    const elapsed = (now - last) / 1000;
    const delta = Math.min(elapsed, 0.1);
    last = now;
    dirty = false;
    if (shown && state.intro < 1 && !state.still) {
      state.intro = Math.min(1, state.intro + Math.min(delta, 0.05) / INTRO_SECONDS);
      dirty = true;
    }
    if (moveCamera(delta, size)) dirty = true;
    if (building.update(delta)) dirty = true;
    surroundings.update();
    pointers.update(size);
    renderer.render(scene, camera);
    if (!shown) {
      shown = true;
      requestAnimationFrame(onReady);
    }
    if (elapsed > 0.25) return;
    pace.frames++;
    pace.time += elapsed;
    if (pace.frames < 45) return;
    if (pace.time / pace.frames > 0.045 && pixelRatio > MIN_PIXEL_RATIO) {
      pixelRatio = Math.max(MIN_PIXEL_RATIO, pixelRatio * 0.78);
      renderer.setPixelRatio(pixelRatio);
    }
    pace.frames = pace.time = 0;
  };

  const schedule = (): void => {
    if (compiled) frame ||= requestAnimationFrame(tick);
  };
  const tick = (now: number): void => {
    frame = 0;
    if (!state.visible || (state.still && !dirty)) return;
    schedule();
    if (dirty || now - last >= IDLE_INTERVAL) draw(now);
  };
  const requestFrame = (): void => {
    dirty = true;
    schedule();
  };

  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    size.width = Math.max(1, entry.contentRect.width);
    size.height = Math.max(1, entry.contentRect.height);
    renderer.setSize(size.width, size.height, false);
    if (shown && state.visible) draw(performance.now());
    else requestFrame();
  });
  observer.observe(canvas);
  canvas.addEventListener("webglcontextrestored", requestFrame);
  state.pick = pointers.pick;
  state.requestFrame = requestFrame;

  let mounted = true;
  void renderer.compileAsync(scene, camera).then(() => {
    if (!mounted) return;
    compiled = true;
    requestFrame();
  });

  return () => {
    mounted = false;
    cancelAnimationFrame(frame);
    observer.disconnect();
    canvas.removeEventListener("webglcontextrestored", requestFrame);
    state.pick = () => null;
    state.requestFrame = () => {};
    building.dispose();
    surroundings.dispose();
    renderer.dispose();
  };
}
