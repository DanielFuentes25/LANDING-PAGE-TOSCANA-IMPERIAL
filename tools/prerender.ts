import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { loadEnv } from "vite";
import { metaPolicy } from "../security/headers.ts";
import { apacheConfig, netlifyHeaders, vercelConfig } from "../security/hosting.ts";
import { type Page, pages } from "../src/content/pages.ts";
import { assertAllowed } from "./content-rules.ts";
import { crawlerFiles, headTags } from "./seo.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const server = path.join(root, "node_modules/.cache/ssr");

const { render } = (await import(pathToFileURL(path.join(server, "entry-server.js")).href)) as {
  render: (path: string) => string;
};
const template = await readFile(path.join(dist, "index.html"), "utf8");
const { VITE_SITE_URL: siteUrl } = loadEnv("production", root, "VITE_");

const replaceOnce = (html: string, mark: string, value: string): string => {
  if (html.split(mark).length !== 2) throw new Error(`Se esperaba una sola vez "${mark}" en dist/index.html`);
  return html.replace(mark, () => value);
};

function compose(page: Page): string {
  const body = render(page.path);
  if (body.includes("style="))
    throw new Error(`${page.path} trae estilos en línea y la política de seguridad los bloquearía`);
  const policy = `<meta http-equiv="Content-Security-Policy" content="${metaPolicy}" />`;
  let html = replaceOnce(template, '<div id="root"></div>', `<div id="root">${body}</div>`);
  html = replaceOnce(html, "<title>Toscana Imperial</title>", headTags(page, siteUrl).join("\n    "));
  html = replaceOnce(html, '<meta charset="utf-8" />', `<meta charset="utf-8" />\n    ${policy}`);
  assertAllowed(html);
  return html;
}

for (const page of pages) {
  const html = compose(page);
  const folder = path.join(dist, page.path);
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "index.html"), html);
  console.log(`  ${page.path.padEnd(22)} ${(html.length / 1024).toFixed(0)} KB de HTML`);
}

await Promise.all([
  ...Object.entries(crawlerFiles(siteUrl)).map(([file, content]) => writeFile(path.join(dist, file), content)),
  writeFile(path.join(dist, "_headers"), netlifyHeaders()),
  writeFile(path.join(dist, ".htaccess"), apacheConfig()),
  writeFile(path.join(dist, ".assetsignore"), ".htaccess\n"),
  writeFile(path.join(root, "vercel.json"), vercelConfig()),
  rm(server, { recursive: true, force: true }),
]);
