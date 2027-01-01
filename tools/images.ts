import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp, { type Sharp } from "sharp";
import { OUTLINE_115, OUTLINE_99 } from "./building-model/plans.ts";
import type { Vec2 } from "./building-model/mesh.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(root, "assets/portafolio");
const out = path.join(root, "src/assets/imagenes");
const publicDir = path.join(root, "public");

type Crop = readonly [left: number, top: number, width: number, height: number];
interface Job {
  id: string;
  file: string;
  crop?: Crop;
  widths: readonly number[];
  prepare?: (image: Sharp) => Promise<Sharp>;
}

const read = (file: string): Sharp => sharp(path.join(source, file));

async function planCutout(image: Sharp, outline: readonly Vec2[]): Promise<Sharp> {
  const upright = await image.rotate(180).png().toBuffer();
  const { width, height } = await sharp(upright).metadata();
  const points = outline.map((p) => p.join(",")).join(" ");
  const mask = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><polygon points="${points}" fill="#fff" stroke="#fff" stroke-width="9" stroke-linejoin="miter"/></svg>`,
  );
  const cut = await sharp(upright)
    .ensureAlpha()
    .composite([{ input: mask, blend: "dest-in" }])
    .png()
    .toBuffer();
  const trimmed = await sharp(cut)
    .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
    .png()
    .toBuffer();
  const size = await sharp(trimmed).metadata();
  return sharp(
    await sharp(trimmed)
      .resize(size.width * 2, size.height * 2, { kernel: "lanczos3" })
      .png()
      .toBuffer(),
  );
}

const onWhite = async (image: Sharp): Promise<Sharp> => image.linear(255 / 238, 0);

async function withoutPanelShadow(image: Sharp): Promise<Sharp> {
  const white = await (await onWhite(image)).png().toBuffer();
  const patch = { create: { width: 14, height: 180, channels: 3 as const, background: "#fff" } };
  return sharp(
    await sharp(white)
      .composite([{ input: patch, left: 580, top: 0 }])
      .png()
      .toBuffer(),
  );
}

const JOBS: readonly Job[] = [
  { id: "fachada", file: "fachada.png", widths: [560, 960, 1483] },
  { id: "fachada-recorte", file: "fachada-recorte.png", widths: [480, 720] },
  { id: "vista-aerea", file: "vista-aerea.png", widths: [560, 1122] },
  { id: "sala", file: "sala.png", crop: [156, 0, 492, 426], widths: [492] },
  { id: "cocina", file: "cocina.png", widths: [480, 720] },
  { id: "bano", file: "bano.png", widths: [480, 720] },
  { id: "habitacion", file: "habitacion.png", widths: [480, 720] },
  { id: "balcon", file: "balcon.png", widths: [480, 721] },
  { id: "apartaestudio-1", file: "apartaestudios.png", crop: [0, 0, 324, 236], widths: [324] },
  { id: "apartaestudio-2", file: "apartaestudios.png", crop: [331, 0, 331, 236], widths: [331] },
  { id: "apartaestudio-3", file: "apartaestudios.png", crop: [670, 0, 342, 236], widths: [342] },
  { id: "jacuzzi", file: "jacuzzi.png", widths: [480, 851] },
  { id: "terraza", file: "terraza.png", widths: [480, 840] },
  { id: "parqueadero", file: "parqueadero.png", widths: [480, 737] },
  { id: "recepcion", file: "recepcion.png", crop: [0, 262, 759, 393], widths: [480, 759] },
  { id: "ascensor", file: "ascensor.png", widths: [480, 851] },
  { id: "balcon-noche", file: "balcon-noche.png", widths: [480, 851] },
  {
    id: "plano-115",
    file: "plano-115-y-99.png",
    widths: [480, 912],
    prepare: (image) => planCutout(image, OUTLINE_115),
  },
  { id: "plano-99", file: "plano-115-y-99.png", widths: [480, 924], prepare: (image) => planCutout(image, OUTLINE_99) },
  {
    id: "plano-terraza",
    file: "plano-99-y-terraza.png",
    widths: [480, 940],
    prepare: async (image) =>
      sharp(await image.rotate(180).png().toBuffer())
        .extract({ left: 514, top: 30, width: 470, height: 510 })
        .resize(940, 1020, { kernel: "lanczos3" }),
  },
  {
    id: "plano-tipo-1",
    file: "planos-apartaestudios.png",
    crop: [24, 14, 570, 386],
    widths: [480, 570],
    prepare: withoutPanelShadow,
  },
  {
    id: "plano-tipo-2",
    file: "planos-apartaestudios.png",
    crop: [44, 430, 436, 436],
    widths: [436],
    prepare: onWhite,
  },
  {
    id: "plano-tipo-3",
    file: "planos-apartaestudios.png",
    crop: [24, 894, 568, 318],
    widths: [480, 568],
    prepare: onWhite,
  },
];

interface Entry {
  width: number;
  height: number;
  widths: number[];
}

async function run(job: Job): Promise<[string, Entry]> {
  let image = read(job.file);
  if (job.prepare) image = await job.prepare(image);
  if (job.crop) {
    const [left, top, width, height] = job.crop;
    image = image.extract({ left, top, width, height });
  }
  const base = await image.png().toBuffer();
  const { width, height } = await sharp(base).metadata();
  const widths = [...new Set(job.widths.map((w) => Math.min(w, width)))];
  const photo = !job.id.startsWith("plano");
  await Promise.all(
    widths.flatMap((w) => {
      const resized = sharp(base).resize({ width: w, withoutEnlargement: true });
      const name = path.join(out, `${job.id}-${w}`);
      return [
        resized
          .clone()
          .avif({ quality: photo ? 56 : 62, effort: 5 })
          .toFile(`${name}.avif`),
        resized
          .clone()
          .webp({ quality: photo ? 78 : 84, effort: 5, smartSubsample: true })
          .toFile(`${name}.webp`),
      ];
    }),
  );
  return [job.id, { width, height, widths }];
}

const LOGO = {
  emblem: { left: 740, top: 0, width: 690, height: 1100 },
  edificio: { left: 555, top: 1270, width: 1050, height: 122 },
  name: { left: 0, top: 1392, width: 2160, height: 357 },
};

async function logos(): Promise<void> {
  const part = async (area: (typeof LOGO)[keyof typeof LOGO]): Promise<Buffer> => {
    const cut = await read("logo.png").extract(area).png().toBuffer();
    return sharp(cut)
      .trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 })
      .png()
      .toBuffer();
  };
  const [emblem, edificio, name] = await Promise.all([part(LOGO.emblem), part(LOGO.edificio), part(LOGO.name)]);

  const k = 4;
  const place = async (input: Buffer, x0: number, y0: number, x1: number, y1: number) => ({
    input: await sharp(input)
      .resize(Math.round((x1 - x0) * k), Math.round((y1 - y0) * k), { fit: "fill" })
      .png()
      .toBuffer(),
    left: Math.round((x0 - 11.8) * k),
    top: Math.round((y0 - 19.6) * k),
  });
  const horizontal = await sharp({
    create: {
      width: Math.round(274.4 * k),
      height: Math.round(60.4 * k),
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([
      await place(emblem, 11.8, 19.6, 53.1, 77.1),
      await place(edificio, 58.1, 28.7, 168, 39.7),
      await place(name, 54.5, 41.8, 285.7, 79.8),
    ])
    .png()
    .toBuffer();
  await Promise.all([
    sharp(horizontal)
      .resize({ width: 560 })
      .webp({ quality: 90, effort: 6 })
      .toFile(path.join(out, "logo-horizontal.webp")),
    read("logo.png")
      .resize({ width: 640 })
      .webp({ quality: 90, effort: 6 })
      .toFile(path.join(out, "logo-vertical.webp")),
    sharp(emblem).resize({ height: 440 }).webp({ quality: 90, effort: 6 }).toFile(path.join(out, "logo-emblema.webp")),
  ]);

  const icon = async (size: number, padding: number): Promise<Buffer> =>
    sharp({ create: { width: size, height: size, channels: 4, background: "#041e35" } })
      .composite([
        {
          input: await sharp(emblem)
            .resize({
              height: Math.round(size * (1 - padding * 2)),
              width: Math.round(size * (1 - padding * 2)),
              fit: "inside",
            })
            .png()
            .toBuffer(),
        },
      ])
      .png({ compressionLevel: 9 })
      .toBuffer();
  await Promise.all(
    (
      [
        ["favicon-48.png", 48, 0.06],
        ["apple-touch-icon.png", 180, 0.13],
        ["icono-192.png", 192, 0.13],
        ["icono-512.png", 512, 0.16],
      ] as const
    ).map(async ([file, size, padding]) => writeFile(path.join(publicDir, file), await icon(size, padding))),
  );

  const veil = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><defs><linearGradient id="v" x1="0" x2="1"><stop offset="0" stop-color="#041e35"/><stop offset=".42" stop-color="#041e35" stop-opacity=".94"/><stop offset=".72" stop-color="#041e35" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="630" fill="url(#v)"/></svg>`,
  );
  const facade = await read("fachada.png").resize(1200, 630, { fit: "cover", position: "top" }).toBuffer();
  const mark = await read("logo.png").resize({ width: 430 }).png().toBuffer();
  await sharp(facade)
    .composite([{ input: veil }, { input: mark, left: 70, top: 140 }])
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(publicDir, "compartir.jpg"));
}

await mkdir(out, { recursive: true });
await mkdir(publicDir, { recursive: true });
const known = new Set(JOBS.map((job) => job.id));
for (const file of await readdir(out)) {
  const id = file.replace(/-\d+\.(avif|webp)$/, "");
  if (known.has(id)) await rm(path.join(out, file));
}
const [entries] = await Promise.all([Promise.all(JOBS.map(run)), logos()]);
await writeFile(path.join(out, "manifest.json"), `${JSON.stringify(Object.fromEntries(entries), null, 1)}\n`);
console.log(`${entries.length} imágenes listas en src/assets/imagenes`);
