import { readdir, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Placement, bake } from "./bake.ts";
import { exportModel } from "./export.ts";
import { baseFloor, crown, familyFloor, studioFloor, terraceFloor } from "./modules.ts";
import { FAMILY_FLOOR, STUDIO_FLOOR, TERRACE_FLOOR } from "./plans.ts";
import { levelY, mx, mz } from "./scale.ts";
import { exportTextures } from "./textures.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "src/assets/modelo");
const fast = process.argv.includes("--rapido");
const clock = Date.now();

const base = baseFloor();
const family = familyFloor();
const studios = studioFloor();
const terrace = terraceFloor();
const roof = crown();
const place = (mesh: Placement["mesh"], ...levels: number[]): Placement[] =>
  levels.map((level) => ({ mesh, level, y: levelY(level) }));
const placements = [
  ...place(base, 1),
  ...place(family, 2, 3, 4, 5),
  ...place(studios, 6, 7),
  ...place(terrace, 8),
  ...place(roof, 9),
];

console.log("Calculando la luz...");
const light = await bake(placements, fast ? { sky: 32, bounce: 24, bounces: 1 } : { sky: 176, bounce: 96, bounces: 3 });
await Promise.all([
  exportModel(
    out,
    path.join(root, "assets/modelo"),
    [base, family, studios, terrace, roof].map((mesh) => ({ mesh, light: light.get(mesh)! })),
  ),
  exportTextures(out),
]);
const round = (n: number): number => Math.round(n * 100) / 100;
const areas = Object.fromEntries(
  Object.entries({ family: FAMILY_FLOOR, studios: STUDIO_FLOOR, terrace: TERRACE_FLOOR }).map(([floor, plan]) => [
    floor,
    plan.units
      .filter(({ unit }) => unit !== 0)
      .map(({ unit, outline }) => ({ unit, outline: outline.map(([x, y]) => [round(mx(x)), round(mz(y))]) })),
  ]),
);
await writeFile(path.join(root, "src/features/building/data/unit-areas.json"), `${JSON.stringify(areas)}\n`);
for (const file of await readdir(out))
  console.log(`  ${file.padEnd(24)} ${((await stat(path.join(out, file))).size / 1024).toFixed(0)} KB`);
console.log(`Listo en ${((Date.now() - clock) / 1000).toFixed(0)} s`);
