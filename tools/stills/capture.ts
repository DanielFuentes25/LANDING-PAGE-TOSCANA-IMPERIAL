import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { type Browser, chromium, type Page } from "playwright-core";
import sharp from "sharp";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const out = path.join(root, "src/assets/escena");

const SCENES = [
  { name: "inicio", stop: 0, lights: 0.25 },
  { name: "completo", stop: 0, lights: 1 },
  { name: "lobby", stop: 1, lights: 1 },
  { name: "familiar", stop: 2, lights: 1 },
  { name: "estudios", stop: 6, lights: 1 },
  { name: "terraza", stop: 9, lights: 1 },
] as const;
const SIZES = [
  { suffix: "ancho", width: 1600, height: 900, query: "" },
  { suffix: "alto", width: 780, height: 1560, query: "&alto=1" },
] as const;
const COVERS = [
  { name: "apartamentos", stop: 5 },
  { name: "apartaestudios", stop: 6 },
] as const;
const COVER_SIZE = { width: 1600, height: 1200 };
const COVER_WIDTHS = [900, 1600];

async function openBrowser(): Promise<Browser> {
  for (const channel of ["msedge", "chrome"]) {
    try {
      return await chromium.launch({
        channel,
        args: ["--use-angle=default", "--enable-gpu", "--ignore-gpu-blocklist"],
      });
    } catch {}
  }
  throw new Error("Se necesita Microsoft Edge o Google Chrome instalado");
}

const server = await createServer({ root, server: { port: 5198 }, logLevel: "error" });
await server.listen();
const browser = await openBrowser();

async function draw(page: Page, name: string, query: string): Promise<Buffer> {
  await page.goto(`http://localhost:5198/tools/stills/index.html?${query}`);
  await page.waitForSelector("body[data-listo], body[data-error]", { timeout: 60_000 });
  if (await page.$("body[data-error]"))
    throw new Error(`No se pudo dibujar la escena ${name}: revisa que exista el modelo (npm run modelo)`);
  return page.screenshot();
}

async function save(file: string, picture: Buffer, width: number): Promise<void> {
  const image = await sharp(picture).resize({ width }).webp({ quality: 76, effort: 6 }).toBuffer();
  await writeFile(path.join(out, file), image);
  console.log(`  ${file.padEnd(26)} ${(image.length / 1024).toFixed(0)} KB`);
}

const shootTour = async ({ suffix, width, height, query }: (typeof SIZES)[number]): Promise<void> => {
  const page = await browser.newPage({ viewport: { width, height } });
  for (const { name, stop, lights } of SCENES)
    await save(`${name}-${suffix}.webp`, await draw(page, name, `parada=${stop}&luces=${lights}${query}`), width);
};

const shootCovers = async (): Promise<void> => {
  const page = await browser.newPage({ viewport: COVER_SIZE });
  for (const { name, stop } of COVERS) {
    const picture = await draw(page, name, `parada=${stop}&centrado=1`);
    for (const width of COVER_WIDTHS) await save(`${name}-${width}.webp`, picture, width);
  }
};

try {
  await mkdir(out, { recursive: true });
  const only = process.argv[2];
  await Promise.all([...(only === "portadas" ? [] : SIZES.map(shootTour)), shootCovers()]);
} finally {
  await browser.close();
  await server.close();
}
