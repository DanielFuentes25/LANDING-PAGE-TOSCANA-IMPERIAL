import { MathUtils, type PerspectiveCamera } from "three";
import { cameraPose } from "../lib/choreography.ts";
import type { SceneState } from "./scene-state.ts";

export const FOV = 28;
const HALF_TAN = Math.tan(MathUtils.degToRad(FOV / 2));
const DRIFT_DEGREES = 2.6;
const DRIFT_SPEED = 0.16;

export interface Size {
  width: number;
  height: number;
}

export function createCameraRig(camera: PerspectiveCamera, state: SceneState): (delta: number, size: Size) => boolean {
  let clock = 0;
  let now: number[] | null = null;

  return (delta, { width, height }) => {
    clock += state.still ? 0 : delta;
    const pose = cameraPose(state.shots, state.progress);
    const [x0, y0, x1, y1] = state.frame;
    const aspect = width / height;
    const distance =
      Math.max(pose.height / Math.max(0.1, y1 - y0), pose.width / (Math.max(0.1, x1 - x0) * aspect)) / (2 * HALF_TAN);
    const goal = [
      pose.x,
      pose.y,
      pose.z,
      pose.azimuth + state.drag + Math.sin(clock * DRIFT_SPEED) * DRIFT_DEGREES,
      pose.pitch,
      distance,
      0.5 - (x0 + x1) / 2,
      0.5 - (y0 + y1) / 2,
    ];
    now ??= [...goal];
    const ease = state.still ? 1 : 1 - Math.exp(-delta * 7);
    let moving = false;
    for (let i = 0; i < goal.length; i++) {
      const gap = goal[i]! - now[i]!;
      if (Math.abs(gap) > 0.002) moving = true;
      now[i]! += gap * ease;
    }
    const [x, y, z, azimuth, pitch, d, shiftX, shiftY] = now as [
      number,
      number,
      number,
      number,
      number,
      number,
      number,
      number,
    ];
    const a = MathUtils.degToRad(azimuth);
    const p = MathUtils.degToRad(pitch);
    camera.position.set(x + Math.sin(a) * Math.cos(p) * d, y + Math.sin(p) * d, z + Math.cos(a) * Math.cos(p) * d);
    camera.lookAt(x, y, z);
    camera.aspect = aspect;
    camera.near = Math.max(0.5, d * 0.05);
    camera.far = 420;
    camera.setViewOffset(width, height, shiftX * width, shiftY * height, width, height);
    camera.updateMatrixWorld();
    return moving;
  };
}
