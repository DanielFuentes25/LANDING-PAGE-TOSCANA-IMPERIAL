import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { metaPolicy } from "../security/headers.ts";
import { apacheConfig, netlifyHeaders, vercelConfig } from "../security/hosting.ts";
import { assertAllowed } from "./content-rules.ts";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
const server = path.join(root, "node_modules/.cache/ssr");

const { render } = (await import(pathToFileURL(path.join(server, "entry-server.js")).href)) as { render: () => string };
const template = await readFile(path.join(dist, "index.html"), "utf8");

const replaceOnce = (html: string, mark: string, value: string): string => {
  if (html.split(mark).length !== 2) throw new Error(`Se esperaba una sola vez "${mark}" en dist/index.html`);
  return html.replace(mark, () => value);
};

const body = render();
if (body.includes("style=")) throw new Error("El HTML trae estilos en línea y la política de seguridad los bloquearía");

let html = replaceOnce(template, '<div id="root"></div>', `<div id="root">${body}</div>`);
html = replaceOnce(
  html,
  '<meta charset="utf-8" />',
  `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${metaPolicy}" />`,
);
assertAllowed(html);

await Promise.all([
  writeFile(path.join(dist, "index.html"), html),
  writeFile(path.join(dist, "_headers"), netlifyHeaders()),
  writeFile(path.join(dist, ".htaccess"), apacheConfig()),
  writeFile(path.join(dist, ".assetsignore"), ".htaccess\n"),
  writeFile(path.join(root, "vercel.json"), vercelConfig()),
  rm(server, { recursive: true, force: true }),
]);
console.log(`Página escrita: ${(html.length / 1024).toFixed(0)} KB de HTML`);
